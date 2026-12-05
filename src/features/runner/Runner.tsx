import { useId, type CSSProperties } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCheck,
  Pencil,
  Send,
  ShieldX,
} from "lucide-react";
import { answerError } from "../../../shared/forms.ts";
import { type Draft } from "../../models/forms";
import { contrast } from "../../utils/contrast";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { AnswerInput } from "./AnswerInput";
import { useRunner } from "./useRunner";
import { ZoomableImage } from "./ZoomableImage";
import { IntegrityWarning } from "./IntegrityWarning";
import { appName } from "../../config";
import { CompositionChips } from "../worksheets/Composition";
import { summaryFromQuestions, blockLabel } from "../worksheets/summary";
import { answerText } from "../worksheets/answerText";

export function Runner({
  draft,
  slug,
  version = 0,
  mobile = false,
  requiresStudentName = false,
}: {
  draft: Draft;
  slug?: string;
  version?: number;
  mobile?: boolean;
  requiresStudentName?: boolean;
}) {
  const {
    answers,
    index,
    previous,
    busy,
    operation,
    error,
    done,
    abandoned,
    integrityBlocked,
    integrityWarning,
    dismissIntegrityWarning,
    focusLosses,
    abandon,
    reviewing,
    fromReview,
    names,
    focus,
    list,
    q,
    image,
    update,
    advance,
    submit,
    editStep,
    backToLast,
    uploadFile,
    studentName,
    updateStudentName,
  } = useRunner(draft, slug, version, requiresStudentName);
  const id = useId();
  const titleId = id + "-question",
    descriptionId = id + "-description",
    errorId = id + "-error";
  const worksheet = requiresStudentName;
  const blocks = worksheet ? summaryFromQuestions(draft.questions) : undefined;
  const total = list.length;
  const last = index === total - 1;
  const progress = reviewing ? total : Math.max(0, index);
  const pending =
    worksheet && reviewing
      ? list.filter((item) => item.type !== "info" && answerError(item, answers[item.id]))
      : [];
  const bg = draft.theme.image
    ? `linear-gradient(${draft.theme.background}db,${draft.theme.background}db),url(${image(draft.theme.image)})`
    : undefined;
  return (
    <main
      className={
        "runner " +
        (slug ? "runner-protected " : "") +
        (mobile ? "mobile " : "") +
        (worksheet ? "runner-worksheet" : "") +
        (worksheet &&
        index === -1 &&
        !done &&
        !reviewing &&
        !integrityBlocked
          ? " runner-cover-view"
          : "")
      }
      onContextMenu={slug ? (e) => e.preventDefault() : undefined}
      onCopy={slug ? (e) => e.preventDefault() : undefined}
      onCut={slug ? (e) => e.preventDefault() : undefined}
      onDragStart={slug ? (e) => e.preventDefault() : undefined}
      style={
        {
          backgroundColor: draft.theme.background,
          backgroundImage: bg,
          fontFamily: draft.theme.font + ", sans-serif",
          "--accent": draft.theme.accent,
          "--runner-bg": draft.theme.background,
          "--ink": bg ? "#202e29" : contrast(draft.theme.background),
          "--button-text": contrast(draft.theme.accent),
        } as CSSProperties
      }
    >
      <header>
        <span className="mark" aria-hidden="true">
          F
        </span>
        <span className="runner-doc-title">{draft.title}</span>
        {worksheet && index >= 0 && !done && (
          <span className="runner-student" title={studentName}>
            {studentName}
          </span>
        )}
        {!slug && <span className="preview-badge">Vista previa</span>}
      </header>

      {integrityWarning !== null && (
        <IntegrityWarning
          count={integrityWarning}
          onDismiss={dismissIntegrityWarning}
        />
      )}

      {worksheet && !done && !integrityBlocked && index >= 0 && (
        <div className="runner-progress">
          <div className="runner-progress-label">
            <span>{reviewing ? "Revisión final" : `Paso ${index + 1} de ${total}`}</span>
            <span>
              {Math.round(
                ((progress + (reviewing ? 0 : 1)) / Math.max(1, total)) * 100,
              )}
              %
            </span>
          </div>
          {total <= 40 ? (
            <div
              className="runner-step-track"
              style={{ "--steps": total } as CSSProperties}
              aria-hidden="true"
            >
              {Array.from({ length: total }, (_, step) => (
                <span
                  key={step}
                  className={
                    step < progress
                      ? "done"
                      : step === progress && !reviewing
                        ? "current"
                        : ""
                  }
                />
              ))}
            </div>
          ) : (
            <progress
              aria-label="Progreso de la ficha"
              max={total || 1}
              value={progress}
            />
          )}
        </div>
      )}

      {done ? (
        <section
          className={`runner-complete${abandoned ? " is-abandoned" : ""}`}
          key="complete"
        >
          <span
            className={`completion-mark${abandoned ? " completion-mark-alert" : ""}`}
          >
            {abandoned ? (
              <ShieldX size={28} aria-hidden="true" />
            ) : (
              <Check size={28} aria-hidden="true" />
            )}
          </span>
          <h1 tabIndex={-1} ref={focus}>
            {abandoned
              ? "La ficha se cerró"
              : slug
                ? worksheet
                  ? "Entrega enviada"
                  : "Gracias por participar."
                : "Fin de la vista previa"}
          </h1>
          <p>
            {abandoned
              ? `Saliste de la ficha ${focusLosses} veces. La entrega se envió vacía.`
              : slug
                ? worksheet
                  ? `${studentName}, tu ficha quedó registrada. Tu docente va a recibir tus respuestas.`
                  : "Tu respuesta se envió correctamente. Ya podés cerrar esta página."
                : "Este recorrido fue de prueba. No se envió ninguna respuesta."}
          </p>
          {abandoned && (
            <p className="completion-note">
              Avisá a tu docente si necesitás recuperar la actividad.
            </p>
          )}
          {!abandoned && slug && worksheet && (
            <p className="completion-note">Ya podés cerrar esta página.</p>
          )}
        </section>
      ) : integrityBlocked ? (
        <section className="runner-question integrity-blocked" key="blocked">
          <span className="integrity-blocked-mark" aria-hidden="true">
            <ShieldX />
          </span>
          <h1 tabIndex={-1} ref={focus}>
            {error ? "No pudimos cerrar la ficha" : "La ficha se cerró"}
          </h1>
          {operation === "abandon" ? (
            <p className="integrity-blocked-status" role="status">
              <LoadingSpinner label="Cerrando la ficha" />
              Cerrando la ficha…
            </p>
          ) : error ? (
            <>
              <p>
                Saliste de la ficha repetidamente y no pudimos registrar el
                cierre.
              </p>
              <p role="alert" className="answer-error">
                {error}
              </p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => void abandon(focusLosses)}
                >
                  Reintentar
                </button>
              </div>
            </>
          ) : (
            <p>Saliste de la ficha repetidamente. La entrega se envió vacía.</p>
          )}
        </section>
      ) : reviewing ? (
        <section className="runner-question worksheet-review" key="review">
          <div className="review-heading">
            <span className="review-mark" aria-hidden="true">
              <ClipboardCheck />
            </span>
            <div>
              <h1 tabIndex={-1} ref={focus}>
                {slug ? "Revisá tu entrega" : "Revisá el recorrido"}
              </h1>
              <p>
                {studentName},{" "}
                {slug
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
                    Editar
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
                : slug
                  ? "Enviar ficha"
                  : "Finalizar prueba"}
            </button>
            <button type="button" disabled={busy} onClick={backToLast}>
              <ArrowLeft size={16} aria-hidden="true" />
              Volver
            </button>
            <span className="answer-hint">
              {slug
                ? "Al enviar, no vas a poder modificar tus respuestas."
                : "Esta es una vista previa: no se envía ninguna respuesta."}
            </span>
          </div>
        </section>
      ) : index === -1 ? (
        <section className="runner-question worksheet-cover" key="student-name">
          <div className="worksheet-cover-meta">
            <span>Ficha digital</span>
            <span>{total} bloques</span>
          </div>
          <h1 tabIndex={-1} ref={focus}>
            {draft.title}
          </h1>
          <CompositionChips
            blocks={blocks}
            limit={7}
            className="worksheet-cover-chips"
          />
          <form
            className="worksheet-identification"
            onSubmit={(event) => {
              event.preventDefault();
              void advance();
            }}
          >
            <label>
              <span>Nombre del estudiante</span>
              <input
                className="worksheet-name-input"
                type="text"
                autoComplete="off"
                placeholder="Ej. Lucía Pérez"
                required
                maxLength={240}
                value={studentName}
                aria-invalid={!!error}
                aria-describedby={errorId}
                onChange={(event) => updateStudentName(event.target.value)}
              />
              <small>Tu nombre quedará asociado a esta entrega.</small>
            </label>
            <p id={errorId} className="answer-error" role="alert">
              {error}
            </p>
            <div className="actions">
              <button className="primary" type="submit">
                Empezar
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <span className="answer-hint">
                Al finalizar vas a poder revisar tus respuestas.
              </span>
            </div>
            <p className="worksheet-integrity-note">
              <ShieldX aria-hidden="true" />
              Mantené esta pestaña abierta durante la actividad. Si la
              abandonás, queda registrado.
            </p>
          </form>
        </section>
      ) : q ? (
        <section
          key={q.id}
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
              void advance();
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
                    : last
                      ? worksheet
                        ? "Revisar entrega"
                        : slug
                          ? "Enviar respuesta"
                          : "Finalizar prueba"
                      : fromReview
                        ? "Volver a la revisión"
                        : "Continuar"}
                {!busy && <ArrowRight size={16} aria-hidden="true" />}
              </button>
              {(index > 0 || requiresStudentName) && (
                <button type="button" disabled={busy} onClick={previous}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Volver
                </button>
              )}
              {q.type !== "info" && !q.required && !answers[q.id] && (
                <span className="answer-hint">
                  Podés continuar sin responder.
                </span>
              )}
            </div>
          </form>
        </section>
      ) : (
        <section>Añadí una pregunta para ver el recorrido.</section>
      )}

      <footer>
        <span>{appName}</span>
        {worksheet ? (
          <span>
            {done
              ? "Entrega completada"
              : reviewing
                ? "Revisión final"
                : index < 0
                  ? `${total} bloques`
                  : studentName}
          </span>
        ) : (
          <span>
            {done ? "Completado" : `${Math.max(0, index)} de ${total} completadas`}
          </span>
        )}
        {!worksheet && (
          <progress
            aria-label="Preguntas completadas"
            max={total || 1}
            value={done ? total : Math.max(0, index)}
          />
        )}
      </footer>
    </main>
  );
}
