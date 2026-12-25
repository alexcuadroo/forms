import { toast } from "sonner";
import { useEffect, useReducer, useRef, useState } from "react";
import { answerError, visible } from "../../../shared/forms.ts";
import { cleanStudentName } from "../../../shared/worksheet-exercises.ts";
import { api, maxUploadBytes, upload } from "../../api/client";
import { useOperation } from "../../hooks/useOperation";
import { useUnloadWarning } from "../../hooks/useUnloadWarning";
import { msg } from "../../utils/errors";
import type { Answer, Draft, Q } from "../../models/forms";
import { clearAttempt, saveAttempt, type Attempt } from "./attempt";
import { answersAfter, droppedFiles, firstIssue, initialRunner, normalizedAnswer, normalizedAnswers, runnerReducer } from "./runnerState";
import { useIntegrityGuard } from "./useIntegrityGuard";

export type RunnerOptions = {
  draft: Draft;
  /** Sin enlace público es una vista previa: no se envía nada. */
  slug?: string;
  version: number;
  requiresStudentName: boolean;
  /** Avance recuperado de una carga anterior de la página. */
  saved?: Attempt;
};

export function useRunner({ draft, slug, version, requiresStudentName, saved }: RunnerOptions) {
  const [state, dispatch] = useReducer(runnerReducer, undefined, () => restored(saved) ?? initialRunner(requiresStudentName));
  const { operation, busy, run } = useOperation<"upload" | "submit" | "abandon">();
  const [token] = useState(() => saved?.token ?? crypto.randomUUID());
  const focus = useRef<HTMLHeadingElement>(null);
  const { phase, index, answers } = state;
  const list = visible(draft.questions, answers);
  const question: Q | undefined = list[index];
  const answering = phase === "question" || phase === "review";
  const base = "/public/" + slug;

  const guard = useIntegrityGuard({
    enabled: Boolean(slug) && requiresStudentName && answering && !busy,
    initialLosses: saved?.losses ?? 0,
    onExceeded: (losses) => void abandon(losses),
  });
  useUnloadWarning(Boolean(slug) && answering && (requiresStudentName || Object.keys(answers).length > 0));
  useEffect(() => {
    focus.current?.focus();
  }, [phase, index]);

  const { losses } = guard;
  useEffect(() => {
    if (!slug) return;
    if (state.phase === "submitted" || state.phase === "abandoned") clearAttempt(slug, version);
    else saveAttempt(slug, version, { token, losses, state });
  }, [slug, version, token, losses, state]);

  const fail = (error: unknown) => dispatch({ type: "fail", error: msg(error) });

  function update(value: Answer, filename?: string) {
    if (!question) return;
    const { id } = question;
    if (slug)
      for (const file of droppedFiles(draft.questions, answers, answersAfter(draft.questions, answers, id, value)))
        // Si falla, el servidor lo descarta al vencer.
        api(`${base}/upload/${token}/${file}`, "DELETE").catch(() => {});
    dispatch({ type: "answer", id, value, filename, questions: draft.questions });
  }

  function start() {
    if (cleanStudentName(state.studentName)) dispatch({ type: "start" });
    else fail(new Error("Ingresá un nombre válido para el estudiante (hasta 120 caracteres)."));
  }

  function advance() {
    if (busy || !question) return;
    const value = normalizedAnswer(question, answers[question.id]);
    if (value !== undefined && value !== answers[question.id]) update(value);
    const issue = answerError(question, value);
    if (issue) {
      fail(new Error(issue));
      focus.current
        ?.closest("section")
        ?.querySelector<HTMLElement>(".answer-fieldset :is(input, textarea, select, button)")
        ?.focus();
    } else if (state.fromReview) dispatch({ type: "review" });
    else if (index < list.length - 1) dispatch({ type: "goTo", index: index + 1 });
    else if (requiresStudentName) dispatch({ type: "review" });
    else void submit();
  }

  function previous() {
    if (busy) return;
    if (index > 0) dispatch({ type: "goTo", index: index - 1 });
    else if (requiresStudentName) dispatch({ type: "cover" });
  }

  function submit() {
    // El último cambio todavía puede no estar en `answers`: se normaliza acá.
    const final = normalizedAnswers(draft.questions, answers);
    const issue = firstIssue(draft, final);
    if (issue) {
      dispatch({ type: "goTo", ...issue });
      return;
    }
    return run("submit", async () => {
      if (slug)
        await api(`${base}/responses`, "POST", {
          token,
          version,
          answers: final,
          ...(requiresStudentName && {
            studentName: cleanStudentName(state.studentName),
            focusLosses: guard.losses,
          }),
        });
      dispatch({ type: "finish", phase: "submitted" });
      toast.success(!slug ? "Vista previa completada." : requiresStudentName ? "Ficha enviada." : "Respuesta enviada.");
    }, fail);
  }

  function abandon(losses: number) {
    return run("abandon", async () => {
      dispatch({ type: "block" });
      await api(`${base}/abandon`, "POST", {
        token,
        version,
        answers: normalizedAnswers(draft.questions, answers),
        focusLosses: losses,
        studentName: cleanStudentName(state.studentName),
      });
      dispatch({ type: "finish", phase: "abandoned" });
      toast.error("La ficha se cerró por salir repetidamente. Se entregó lo que habías respondido.");
    }, fail);
  }

  function uploadFile(file: File | undefined) {
    if (!file || !question) return;
    const { id } = question;
    return run("upload", async () => {
      if (file.size > maxUploadBytes) throw new Error("El archivo supera los 10 MB.");
      update(
        slug ? await upload(`${base}/upload/${version}/${id}/${token}`, file) : crypto.randomUUID(),
        file.name,
      );
    }, fail);
  }

  return {
    ...state,
    list,
    question,
    busy,
    operation,
    focus,
    integrityWarning: guard.warning,
    dismissIntegrityWarning: guard.dismissWarning,
    focusLosses: guard.losses,
    image: (id: string) => (slug ? `/api${base}/media/${version}/${id}` : "/api/admin/files/" + id),
    setStudentName: (value: string) => dispatch({ type: "name", value }),
    start,
    update,
    advance,
    previous,
    submit,
    abandon,
    uploadFile: (file: File | undefined) => void uploadFile(file),
    editStep: (step: number) => dispatch({ type: "goTo", index: step, fromReview: true }),
    backToLast: () => dispatch({ type: "goTo", index: Math.max(0, list.length - 1) }),
  };
}

function restored(saved?: Attempt) {
  if (!saved) return undefined;
  const { state } = saved;
  // El cierre quedó sin confirmar: se ofrece reintentar.
  return state.phase === "blocked" ? { ...state, error: state.error || "El cierre quedó sin registrar." } : { ...state, error: "" };
}
export type RunnerController = ReturnType<typeof useRunner>;
