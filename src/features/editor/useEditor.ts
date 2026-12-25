import { toast } from "sonner";
import { useEffect, useEffectEvent, useState } from "react";
import { checkDraft, draftIssue, publicationDraft, question } from "../../../shared/forms.ts";
import { api, upload } from "../../api/client";
import { useDecision } from "../../components/DecisionDialog";
import { useOperation } from "../../hooks/useOperation";
import { useUnloadWarning } from "../../hooks/useUnloadWarning";
import { useNavigationBlocker } from "../../lib/navigation";
import { imagePalette } from "../../utils/imagePalette";
import { compressBackground } from "../../utils/compressBackground";
import { type Form, type Draft, type Q, type Rule } from "../../models/forms";
import { editQuestion } from "./editQuestion";

export type EditorTab = "Preguntas" | "Diseño" | "Vista previa";

export function useEditor(form: Form, back: () => void) {
  const ask = useDecision();
  const worksheet = form.kind === "worksheet";
  const [saved, setSaved] = useState(form);
  const [draft, setDraft] = useState<Draft>(form.draft);
  const [selected, select] = useState(0);
  const [tab, setTab] = useState<EditorTab>("Preguntas");
  const { operation, setOperation, busy, run } = useOperation();
  const current: Q | undefined = draft.questions[selected];
  const prior = draft.questions.slice(0, selected);
  const dirty = draft !== saved.draft && JSON.stringify(draft) !== JSON.stringify(saved.draft);

  function confirmDiscard(leave: () => void) {
    ask({
      title: "¿Salir del editor?",
      description: "Si volvés al panel, se perderán los cambios sin guardar.",
      acceptLabel: "Descartar y salir",
      onAccept: leave,
    });
  }
  useUnloadWarning(dirty);
  useNavigationBlocker(dirty, confirmDiscard);

  const patch = (change: Partial<Draft>) =>
    setDraft((value) => ({ ...value, ...change }));

  /** Reemplaza la lista solo si el borrador resultante sigue siendo válido. */
  function replace(questions: Q[], at = selected) {
    const error = checkDraft({ ...draft, questions }, false, form.kind);
    if (error) {
      toast.warning(error, { id: "draft-edit" });
      return false;
    }
    patch({ questions });
    select(Math.min(at, Math.max(0, questions.length - 1)));
    return true;
  }
  function edit(change: Partial<Q>) {
    if (!current) return;
    const { questions, keyLost } = editQuestion(draft.questions, selected, change);
    if (replace(questions) && keyLost)
      toast.warning("La respuesta correcta ya no coincide con ninguna opción. Volvé a elegirla.", { id: "grading-lost" });
  }
  function add() {
    replace([...draft.questions, question()], draft.questions.length);
  }
  function duplicate() {
    if (!current) return;
    const copy = { ...structuredClone(current), id: crypto.randomUUID() };
    replace([...prior, current, copy, ...draft.questions.slice(selected + 1)], selected + 1);
  }
  function remove() {
    if (!current) return;
    const at = selected;
    if (!replace(draft.questions.filter((_, i) => i !== at))) return;
    toast(worksheet ? "Bloque eliminado." : "Pregunta eliminada.", {
      id: "question-removed",
      duration: 8000,
      action: { label: "Deshacer", onClick: () => restore(current, at) },
    });
  }
  function restore(removed: Q, at: number) {
    setDraft((value) => {
      const questions = [...value.questions.slice(0, at), removed, ...value.questions.slice(at)];
      const next = { ...value, questions };
      // Una condición suya pudo quedar sin la pregunta de la que depende.
      if (!checkDraft(next, false, form.kind)) return next;
      questions[at] = { ...removed, rules: [] };
      return next;
    });
    select(at);
    setTab("Preguntas");
  }
  function move(by: number) {
    const list = [...draft.questions];
    [list[selected], list[selected + by]] = [list[selected + by], list[selected]];
    replace(list, selected + by);
  }
  function editRule(index: number, change: Partial<Rule>) {
    if (current) edit({ rules: current.rules.map((rule, i) => (i === index ? { ...rule, ...change } : rule)) });
  }

  async function shareLink(slug: string, notice: string | number) {
    const done = worksheet ? "Ficha publicada." : "Formulario publicado.";
    const link = new URL("/" + slug, location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      toast.success(`${done} Enlace copiado.`, { id: notice, description: link });
    } catch {
      toast.warning(`${done} No se pudo copiar el enlace.`, {
        id: notice,
        description: "Usá «Copiar enlace» en el panel.",
      });
    }
  }
  function persist(publish: boolean) {
    const issue = draftIssue(draft, publish, form.kind);
    if (issue) {
      if (issue.index !== undefined) {
        setTab("Preguntas");
        select(issue.index);
      }
      toast.warning(issue.message, { id: "draft-validation" });
      return;
    }
    return run(publish ? "Publicando…" : "Guardando…", async () => {
      const result = await api<Form>("/admin/forms/" + form.id, "PUT", {
        draft: publish ? publicationDraft(draft) : draft,
        revision: saved.revision,
        publish,
      });
      toast.dismiss("draft-validation");
      setSaved(result);
      setDraft(result.draft);
      if (!publish) {
        toast.success(worksheet ? "Borrador de la ficha guardado." : "Borrador guardado.", {
          description: result.version > 0
            ? "Quienes respondan siguen viendo la versión publicada hasta que publiques los cambios."
            : undefined,
        });
        return;
      }
      back();
      const notice = toast.success(worksheet ? "Ficha publicada." : "Formulario publicado.");
      if (result.slug) await shareLink(result.slug, notice);
    });
  }

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
    event.preventDefault();
    if (dirty && !busy) void persist(false);
  });
  useEffect(() => {
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const uploadTo = (file: File) => upload(`/admin/forms/${form.id}/media`, file);
  async function uploadBackground(file: File) {
    await run("Optimizando fondo…", async () => {
      const optimized = await compressBackground(file);
      setOperation("Subiendo imagen…");
      const image = await uploadTo(optimized);
      setOperation("Adaptando colores…");
      // Si no se puede decodificar, la imagen ya subida se conserva igual.
      const palette = await imagePalette(optimized).catch(() => undefined);
      setDraft((value) => ({ ...value, theme: { ...value.theme, ...palette, image } }));
      if (palette) toast.success("Colores del fondo y acento adaptados a la imagen.");
      else
        toast.warning(
          "Imagen subida. No se pudieron detectar sus colores; podés ajustarlos manualmente.",
        );
    });
  }
  async function uploadQuestionImage(file: File) {
    if (!current) return;
    const { id } = current;
    await run("Subiendo imagen…", async () => {
      const media = await uploadTo(file);
      setDraft((value) => ({
        ...value,
        questions: value.questions.map((q) => (q.id === id ? { ...q, media } : q)),
      }));
      toast.success("Imagen subida.");
    });
  }

  return {
    draft,
    selected,
    select,
    tab,
    setTab,
    current,
    prior,
    dirty,
    busy,
    operation,
    patch,
    edit,
    add,
    duplicate,
    remove,
    move,
    editRule,
    persist,
    uploadBackground,
    uploadQuestionImage,
    leave: () => (dirty ? confirmDiscard(back) : back()),
  };
}
