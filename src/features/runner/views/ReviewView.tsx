import { useId } from "react";
import { AlertCircle, ArrowLeft, ClipboardCheck, Pencil, Send } from "lucide-react";
import { answerError, isAnswered } from "../../../../shared/forms.ts";
import { LoadingSpinner } from "../../../components/LoadingSpinner";
import { answerText } from "../../worksheets/answerText";
import { blockLabel } from "../../worksheets/summary";
import type { RunnerController } from "../useRunner";

export function ReviewView({ runner, live }: { runner: RunnerController; live: boolean }) {
  const { answers, backToLast, busy, editStep, error, focus, list, names, operation, studentName, submit } = runner;
  const errorId = useId();
  const pending = list.filter((item) => answerError(item, answers[item.id]));
  const blank = list.filter((item) => item.type !== "info" && !isAnswered(answers[item.id])).length;
  return (
    <section className="runner-question worksheet-review">
      <div className="review-heading">
        <span className="review-mark" aria-hidden="true">
          <ClipboardCheck />
        </span>
        <div>
          <h1 tabIndex={-1} ref={focus}>
            {live ? "Revisá tu entrega" : "Revisá el recorrido"}
          </h1>
          <p>
            {studentName},{" "}
            {live
              ? "revisá tus respuestas antes de enviar."
              : "así se ve la revisión final de la ficha."}
          </p>
        </div>
      </div>
      {pending.length > 0 && (
        <div className="review-pending" role="alert">
          <AlertCircle aria-hidden="true" />
          <span>
            Falta responder {pending.length}{" "}
            {pending.length === 1 ? "consigna obligatoria" : "consignas obligatorias"}.
            Podés editar tus respuestas antes de enviar.
          </span>
        </div>
      )}
      {!pending.length && blank > 0 && (
        <p className="review-blank">
          Dejaste {blank} {blank === 1 ? "consigna opcional" : "consignas opcionales"} sin
          responder. Podés completarlas o enviar así.
        </p>
      )}
      <ol className="review-list">
        {list.map((item, step) => {
          if (item.type === "info") return null;
          const text =
            item.type === "file" && answers[item.id]
              ? names[item.id] ?? "Archivo adjunto"
              : answerText(item, answers[item.id]);
          const missing = !text && item.required;
          return (
            <li key={item.id} className={missing ? "is-pending" : undefined}>
              <div className="review-copy">
                <span>{blockLabel(item)}</span>
                <strong>{item.title || "Sin título"}</strong>
                <p className={text ? undefined : "is-empty"}>
                  {text || (item.required ? "Falta responder" : "Sin responder")}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => editStep(step)}
                aria-label={`Editar ${item.title || blockLabel(item)}`}
              >
                <Pencil aria-hidden="true" />
                <span>Editar</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div id={errorId} role="alert" className="answer-error">
        {error && (
          <>
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </>
        )}
      </div>
      <div className="actions review-actions">
        <button type="button" disabled={busy} onClick={backToLast}>
          <ArrowLeft size={16} aria-hidden="true" />
          Volver
        </button>
        <button
          type="button"
          className="primary"
          disabled={busy}
          onClick={() => void submit()}
        >
          {busy ? (
            <LoadingSpinner label="Enviando entrega" />
          ) : (
            <Send size={16} aria-hidden="true" />
          )}
          {operation === "submit"
            ? "Enviando…"
            : live
              ? "Enviar ficha"
              : "Finalizar prueba"}
        </button>
        <span className="answer-hint">
          {live
            ? "Al enviar, no vas a poder modificar tus respuestas."
            : "Esta es una vista previa: no se envía ninguna respuesta."}
        </span>
      </div>
    </section>
  );
}
