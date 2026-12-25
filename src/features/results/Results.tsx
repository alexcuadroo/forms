import { useState } from "react";
import { ArrowLeft, ChevronsDownUp, ChevronsUpDown, Download, Search } from "lucide-react";
import { useDecision } from "../../components/DecisionDialog";
import { ChoiceSummary } from "./ChoiceSummary";
import { exportCsv } from "./exportCsv";
import { formatDate, plural } from "./format";
import { ResponseCard } from "./ResponseCard";
import { choiceQuestions, isFiltered, respondent, sorts, type Sort } from "./resultFilters";
import type { ResultsData } from "./types";
import { useResults } from "./useResults";

export function Results({ id, back }: { id: string; back: () => void }) {
  const { data, failed, reload, deleting, files, versions, rows, filters, change, clear, deleteResponse } = useResults(id);
  const ask = useDecision();
  const [expanded, setExpanded] = useState(false);
  const filtered = isFiltered(filters);
  const choices = data ? choiceQuestions(data) : [];
  const worksheet = data?.kind === "worksheet";

  return (
    <main className="shell results">
      <button onClick={back}>
        <ArrowLeft />
        Panel
      </button>
      <div className="bar results-heading">
        <div>
          <h1>{data?.title || "Resultados"}</h1>
          {data && <Overview data={data} />}
        </div>
        <button disabled={!rows.length} onClick={() => data && exportCsv({ ...data, rows })}>
          <Download />
          {filtered ? `Exportar ${plural(rows.length, "envío filtrado", "envíos filtrados")}` : "Exportar CSV"}
        </button>
      </div>
      {failed && <button onClick={reload}>Volver a cargar los resultados</button>}
      {!data && !failed && <p role="status">Cargando resultados…</p>}
      {data && !data.rows.length && (
        <div className="empty">
          <h2>Todavía no hay envíos</h2>
          <p>Cuando alguien responda, vas a ver acá su entrega.</p>
        </div>
      )}
      {data && data.rows.length > 0 && (
        <>
          <div className="results-toolbar">
            <label className="search">
              <Search aria-hidden="true" />
              <input
                type="search"
                aria-label="Buscar en las respuestas"
                placeholder={worksheet ? "Buscar por estudiante o respuesta" : "Buscar por nombre, respuesta o archivo"}
                value={filters.search}
                onChange={(e) => change({ search: e.target.value })}
              />
            </label>
            {choices.length > 0 && (
              <select aria-label="Filtrar por respuesta" value={filters.answer} onChange={(e) => change({ answer: e.target.value })}>
                <option value="">Todas las respuestas</option>
                {choices.map((q) => (
                  <optgroup key={q.id} label={q.title}>
                    {[...q.options].map((option) => <option key={option} value={`${q.id}:${option}`}>{option}</option>)}
                  </optgroup>
                ))}
              </select>
            )}
            {data.versions.length > 1 && (
              <select aria-label="Filtrar por versión" value={filters.version} onChange={(e) => change({ version: e.target.value })}>
                <option value="">Todas las versiones</option>
                {data.versions.map((v) => <option key={v.version} value={v.version}>Versión {v.version}</option>)}
              </select>
            )}
            <select aria-label="Ordenar envíos" value={filters.sort} onChange={(e) => change({ sort: e.target.value as Sort })}>
              {(Object.keys(sorts) as Sort[])
                .filter((sort) => worksheet || sort !== "score")
                .map((sort) => <option key={sort} value={sort}>{sorts[sort]}</option>)}
            </select>
            {data.files.length > 0 && (
              <label className="results-file-filter">
                <input type="checkbox" checked={filters.onlyFiles} onChange={(e) => change({ onlyFiles: e.target.checked })} />
                Con archivos
              </label>
            )}
          </div>
          <ChoiceSummary versions={data.versions} rows={rows} />
          <div className="bar results-list-heading">
            <h2 role="status">
              {filtered ? `${rows.length} de ${plural(data.rows.length, "envío", "envíos")}` : plural(rows.length, "envío", "envíos")}
            </h2>
            {rows.length > 1 && (
              <button onClick={() => setExpanded(!expanded)}>
                {expanded ? <ChevronsDownUp /> : <ChevronsUpDown />}
                {expanded ? "Contraer todos" : "Abrir todos"}
              </button>
            )}
          </div>
          {!rows.length && (
            <div className="empty">
              <p>No hay envíos que coincidan con los filtros.</p>
              <button onClick={clear}>Limpiar filtros</button>
            </div>
          )}
          {rows.map((row) => {
            const draft = versions.get(row.version);
            const name = respondent(row, draft);
            return (
              <ResponseCard
                // Al abrir o contraer todos se descarta lo que se abrió a mano.
                key={`${row.id}:${expanded}`}
                row={row}
                draft={draft}
                files={files}
                showVersion={data.versions.length > 1}
                open={expanded || data.rows.length === 1}
                deleting={deleting}
                onDelete={() => ask({
                  title: "¿Eliminar envío?",
                  description: `Se eliminarán la respuesta${name && ` de ${name}`} del ${formatDate(row.created)} y sus archivos de forma permanente.`,
                  acceptLabel: "Eliminar envío",
                  onAccept: () => void deleteResponse(row.id),
                })}
              />
            );
          })}
        </>
      )}
    </main>
  );
}

function Overview({ data }: { data: ResultsData }) {
  // Los adjuntos de un envío borrado ya no se cuentan.
  const attached = new Set(data.rows.flatMap((row) => Object.values(row.answers)));
  const files = data.files.filter((file) => attached.has(file.id)).length;
  const scored = data.rows.flatMap(({ score }) => (score?.total ? [score.correct / score.total] : []));
  const left = data.rows.filter((row) => row.focus_losses).length;
  return (
    <p className="results-meta">
      {[
        plural(data.rows.length, "envío recibido", "envíos recibidos"),
        files > 0 && plural(files, "archivo adjunto", "archivos adjuntos"),
        scored.length > 0 && `${Math.round((scored.reduce((sum, value) => sum + value, 0) / scored.length) * 100)} % de aciertos en promedio`,
        left > 0 && `${left} con salidas registradas`,
      ].filter(Boolean).join(" · ")}
    </p>
  );
}
