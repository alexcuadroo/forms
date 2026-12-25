import { useId } from "react";
import { AlertCircle, ArrowLeft, ArrowRight } from "lucide-react";
import { isAnswered } from "../../../../shared/forms.ts";
import { LoadingSpinner } from "../../../components/LoadingSpinner";
import type { Q } from "../../../models/forms";
import { blockLabel } from "../../worksheets/summary";
import { AnswerInput } from "../AnswerInput";
import type { RunnerController } from "../useRunner";
import { ZoomableImage } from "../ZoomableImage";

type Props = { runner: RunnerController; question: Q; live: boolean; worksheet: boolean };

export function QuestionView({ runner, question: q, live, worksheet }: Props) {
  const { advance, answers, busy, error, focus, fromReview, image, index, list, names, operation, previous, update, uploadFile } = runner;
  const id = useId();
  const titleId = id + "-question",
    descriptionId = id + "-description",
    errorId = id + "-error";
  const total = list.length;
  const nextLabel = fromReview
    ? "Volver a la revisión"
    : index < total - 1
      ? "Continuar"
      : worksheet
        ? "Revisar entrega"
        : live
          ? "Enviar respuesta"
          : "Finalizar prueba";
  return (
    <section
      className={
        "runner-question" +
        (worksheet ? " worksheet-step" : "") +
        (q.type === "info" ? " is-reading" : "") +
        (q.exercise?.kind === "word_search" ? " runner-word-search" : "")
      }
    >
      <div className="question-meta">
        <span className="question-kind">
          {worksheet ? blockLabel(q) : `${index + 1} de ${total}`}
        </span>
        {q.type !== "info" && (
          <span className="question-required">
            {q.required ? "Obligatoria" : "Opcional"}
          </span>
        )}
      </div>
      <h1 id={titleId} tabIndex={-1} ref={focus}>
        {q.title || "Pregunta sin título"}
      </h1>
      <p
        id={descriptionId}
        className={
          q.type === "info"
            ? "worksheet-context worksheet-reading-body"
            : worksheet
              ? "worksheet-context"
              : undefined
        }
      >
        {q.description ||
          (q.type === "multi" ? "Podés elegir más de una opción." : "")}
      </p>
      {q.media && (
        <ZoomableImage
          src={image(q.media)}
          alt={
            q.title
              ? `Imagen de la actividad: ${q.title}`
              : "Imagen de la actividad"
          }
        />
      )}
      <form
        aria-labelledby={titleId}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          advance();
        }}
      >
        {q.type !== "info" && (
          <fieldset className="answer-fieldset" disabled={busy}>
            <legend className="visually-hidden">Tu respuesta</legend>
            <AnswerInput
              q={q}
              value={answers[q.id]}
              filename={names[q.id]}
              error={error}
              uploading={operation === "upload"}
              labelledBy={titleId}
              describedBy={`${descriptionId} ${errorId}`}
              update={update}
              uploadFile={uploadFile}
            />
          </fieldset>
        )}
        <div id={errorId} role="alert" className="answer-error">
          {error && (
            <>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </>
          )}
        </div>
        <div className="actions">
          {(index > 0 || worksheet) && (
            <button type="button" disabled={busy} onClick={previous}>
              <ArrowLeft size={16} aria-hidden="true" />
              Volver
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? (
              <LoadingSpinner
                label={
                  operation === "upload"
                    ? "Subiendo archivo"
                    : "Enviando respuesta"
                }
              />
            ) : null}
            {operation === "upload"
              ? "Subiendo archivo…"
              : operation === "submit"
                ? "Enviando…"
                : nextLabel}
            {!busy && <ArrowRight size={16} aria-hidden="true" />}
          </button>
          {q.type !== "info" && !q.required && !isAnswered(answers[q.id]) && (
            <span className="answer-hint">
              Podés continuar sin responder.
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
