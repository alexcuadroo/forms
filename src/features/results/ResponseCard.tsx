import { ExternalLink, Trash2 } from "lucide-react";
import type { Draft, Q } from "../../models/forms";
import { answerText } from "../worksheets/answerText";
import { Attachment } from "./Attachment";
import { formatDate, plural } from "./format";
import { respondent } from "./resultFilters";
import type { ResultFile, ResultRow } from "./types";

type Props = {
  row: ResultRow;
  draft?: Draft;
  files: Map<string, ResultFile>;
  showVersion: boolean;
  open: boolean;
  deleting: boolean;
  onDelete: () => void;
};

export function ResponseCard({ row, draft, files, showVersion, open, deleting, onDelete }: Props) {
  const losses = row.focus_losses ?? 0;
  const { score } = row;
  const blank = !Object.keys(row.answers).length;
  const pending = score ? Object.values(score.scores).filter((item) => item === null).length : 0;
  // En las tareas, el desplegable es el grupo.
  const group = draft?.questions.find((q) => q.type === "select" && row.answers[q.id]);
  const answered = draft?.questions.filter((q) =>
    Object.hasOwn(row.answers, q.id) || (score && Object.hasOwn(score.scores, q.id)));
  return (
    <details className="card response-card" open={open}>
      <summary>
        <span className="response-name">{respondent(row, draft) || "Sin nombre"}</span>
        {group && <span className="response-chip">{String(row.answers[group.id])}</span>}
        {!!score?.total && <span className="response-chip">{score.correct}/{score.total} aciertos</span>}
        {row.abandoned
          ? <span className="response-flag danger">{blank ? "Cerrada sin respuestas" : "Cerrada por salidas"}</span>
          : losses > 0 && <span className="response-flag">{plural(losses, "salida", "salidas")}</span>}
        <span className="response-date">
          {formatDate(row.created)}
          {showVersion && ` · Versión ${row.version}`}
        </span>
      </summary>
      {row.abandoned ? (
        <p className="response-integrity" role="note">
          La ficha se cerró automáticamente por salir de la pestaña repetidamente.{" "}
          {blank
            ? "Esta entrega no contiene respuestas."
            : "Contiene lo respondido hasta ese momento; puede estar incompleta."}
        </p>
      ) : losses > 0 && (
        <p className="response-integrity" role="note">
          Se {losses === 1 ? "registró" : "registraron"} {plural(losses, "salida", "salidas")} de
          la pestaña durante la actividad.
        </p>
      )}
      {pending > 0 && !blank && (
        <p className="response-pending">
          {plural(pending, "respuesta no tiene", "respuestas no tienen")} corrección automática.
        </p>
      )}
      {answered?.map((q) => {
        const points = score?.scores[q.id];
        return (
          <div className="response-answer" key={q.id}>
            <h3>{q.title}</h3>
            <AnswerValue q={q} row={row} files={files} />
            {points === null && (
              <p className="results-meta">
                Revisión docente{q.grading?.kind === "reference" && ` · Referencia: ${q.grading.value}`}
              </p>
            )}
            {points && (
              <p className={points.correct === points.total ? "response-points is-right" : "response-points"}>
                {points.correct}/{points.total} {points.total === 1 ? "acierto" : "aciertos"}
                {points.correct < points.total && q.grading?.kind === "exact" && ` · Correcta: ${q.grading.value}`}
              </p>
            )}
          </div>
        );
      })}
      <button className="response-delete" disabled={deleting} onClick={onDelete}>
        <Trash2 />
        Eliminar envío
      </button>
    </details>
  );
}

function AnswerValue({ q, row, files }: { q: Q; row: ResultRow; files: Map<string, ResultFile> }) {
  const answer = row.answers[q.id];
  if (q.type === "file") {
    const file = files.get(String(answer));
    return file ? <Attachment file={file} /> : <p className="results-meta">{answer ? "Archivo no disponible." : "Sin respuesta"}</p>;
  }
  if (q.type === "url" && typeof answer === "string" && /^https?:\/\//i.test(answer))
    return (
      <a className="answer-link" href={answer} target="_blank" rel="noopener noreferrer">
        {answer}
        <ExternalLink aria-hidden="true" />
      </a>
    );
  return <p className="answer-text">{answerText(q, answer) || "Sin respuesta"}</p>;
}
