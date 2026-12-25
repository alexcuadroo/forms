import { ArrowLeft, Download, Search, Trash2 } from "lucide-react";
import { choice, options } from "../../../shared/forms.ts";
import { useDecision } from "../../components/DecisionDialog";
import type { Draft } from "../../models/forms";
import { answerText } from "../worksheets/answerText";
import { Attachment } from "./Attachment";
import { exportCsv } from "./exportCsv";
import type { ResultFile, ResultRow, ResultsData } from "./types";
import { useResults } from "./useResults";

const formatDate = (value: string) => new Date(value).toLocaleString("es-UY");
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function Results({ id, back }: { id: string; back: () => void }) {
  const {
    data, failed, reload, deleting, search, setSearch, version, setVersion,
    onlyFiles, setOnlyFiles, files, versions, rows, deleteResponse,
  } = useResults(id);
  const ask = useDecision();
  // Los adjuntos de un envío borrado ya no se cuentan.
  const attached = data ? new Set(data.rows.flatMap((row) => Object.values(row.answers))) : undefined;

  return (
    <main className="shell results">
      <button onClick={back}>
        <ArrowLeft />
        Panel
      </button>
      <h1>{data?.title || "Resultados"}</h1>
      <div className="bar">
        <div>
          <h2>Respuestas</h2>
          {data && (
            <p className="results-meta">
              {plural(data.rows.length, "envío recibido", "envíos recibidos")} · {plural(data.files.filter((file) => attached?.has(file.id)).length, "archivo adjunto", "archivos adjuntos")}
            </p>
          )}
        </div>
        <button disabled={!data} onClick={() => data && exportCsv(data)}>
          <Download />
          Exportar CSV
        </button>
      </div>
      {failed && <button onClick={reload}>Volver a cargar los resultados</button>}
      {!data && !failed && <p role="status">Cargando resultados…</p>}
      {data && (
        <>
          <ChoiceSummary data={data} />
          <div className="results-toolbar">
            <label className="search">
              <Search aria-hidden="true" />
              <input
                aria-label="Buscar en las respuestas"
                placeholder={data.kind === "worksheet" ? "Buscar por estudiante o respuesta" : "Buscar respuestas o archivos"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select aria-label="Filtrar por versión" value={version} onChange={(e) => setVersion(e.target.value)}>
              <option value="">Todas las versiones</option>
              {data.versions.map((v) => <option key={v.version} value={v.version}>Versión {v.version}</option>)}
            </select>
            <label className="results-file-filter">
              <input type="checkbox" checked={onlyFiles} onChange={(e) => setOnlyFiles(e.target.checked)} />
              Con archivos
            </label>
          </div>
          <h2>Envíos ({rows.length})</h2>
          {!data.rows.length && <div className="empty">Todavía no hay envíos.</div>}
          {!!data.rows.length && !rows.length && <div className="empty">No hay respuestas que coincidan con los filtros.</div>}
          {rows.map((row) => (
            <ResponseCard
              key={row.id}
              row={row}
              draft={versions.get(row.version)}
              files={files}
              worksheet={data.kind === "worksheet"}
              open={data.rows.length === 1}
              deleting={deleting}
              onDelete={() => ask({
                title: "¿Eliminar envío?",
                description: `Se eliminarán la respuesta del ${formatDate(row.created)} y sus archivos de forma permanente.`,
                acceptLabel: "Eliminar envío",
                onAccept: () => void deleteResponse(row.id),
              })}
            />
          ))}
        </>
      )}
    </main>
  );
}

function ChoiceSummary({ data }: { data: ResultsData }) {
  return data.versions.map(({ version, body }) => {
    const questions = body.questions.filter((q) => choice(q.type));
    if (!questions.length) return null;
    const rows = data.rows.filter((row) => row.version === version);
    return (
      <details className="card" key={version}>
        <summary>Resumen de opciones · Versión {version}</summary>
        {questions.map((q) => (
          <div key={q.id}>
            <h3>{q.title}</h3>
            {options(q).map((option) => (
              <p key={option}>
                {option} · {rows.filter(({ answers }) => {
                  const answer = answers[q.id];
                  return Array.isArray(answer) ? answer.includes(option) : answer === option;
                }).length}
              </p>
            ))}
          </div>
        ))}
      </details>
    );
  });
}

type ResponseCardProps = {
  row: ResultRow;
  draft?: Draft;
  files: Map<string, ResultFile>;
  worksheet: boolean;
  open: boolean;
  deleting: boolean;
  onDelete: () => void;
};

function ResponseCard({ row, draft, files, worksheet, open, deleting, onDelete }: ResponseCardProps) {
  const losses = row.focus_losses ?? 0;
  const { score } = row;
  const blank = !Object.keys(row.answers).length;
  const answered = draft?.questions.filter((q) =>
    Object.hasOwn(row.answers, q.id) || (score && Object.hasOwn(score.scores, q.id)));
  return (
    <details className="card response-card" open={open}>
      <summary>
        {worksheet && <strong>{row.student_name} · </strong>}
        {formatDate(row.created)} · Versión {row.version}
        {!!score?.total && ` · ${score.correct}/${score.total} aciertos`}
        {losses > 0 && <span className="response-flag">{plural(losses, "salida", "salidas")}</span>}
        {row.abandoned && <span className="response-flag danger">{blank ? "Cerrada sin respuestas" : "Cerrada por salidas"}</span>}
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
      {answered?.map((q) => {
        const answer = row.answers[q.id];
        const file = q.type === "file" ? files.get(String(answer)) : undefined;
        const points = score?.scores[q.id];
        return (
          <div className="response-answer" key={q.id}>
            <h3>{q.title}</h3>
            {q.type === "file"
              ? file ? <Attachment file={file} /> : <p className="results-meta">{answer ? "Archivo no disponible." : "Sin respuesta"}</p>
              : <p className="answer-text">{answerText(q, answer) || "Sin respuesta"}</p>}
            {points === null && (
              <p className="results-meta">
                Revisión docente{q.grading?.kind === "reference" && ` · ${q.grading.value}`}
              </p>
            )}
            {points && <p className="results-meta">{points.correct}/{points.total} aciertos</p>}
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
