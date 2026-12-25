import { ExternalLink, FileText, ChartNoAxesColumn, PenLine, Link, LockKeyhole, LockKeyholeOpen, Trash2 } from "lucide-react";
import { status } from "./formStatus";
import { updatedLabel, updatedTitle } from "./worksheetTime";
import type { Row } from "./types";
import type { Library } from "./useLibrary";

export function FormRow({ row, library }: { row: Row; library: Library }) {
  const { busy } = library;
  const state = status(row);
  const title = library.nameOf(row);
  return (
    <article className="form-row">
      <span className="form-icon"><FileText /></span>
      <div className="form-info">
        <h3>{title}</h3>
        <span>{row.questions} {row.questions === 1 ? "pregunta" : "preguntas"} · {row.responses} {row.responses === 1 ? "respuesta" : "respuestas"}{" · "}
          <time dateTime={row.updated} title={updatedTitle(row.updated)}>editado {updatedLabel(row.updated)}</time>
          {state === "Publicado" && (
            <>
              {" · "}
              <a href={`/${row.slug}`} target="_blank" rel="noreferrer" aria-label={`Abrir ${title} como lo ve quien responde`}>
                /{row.slug} <ExternalLink aria-hidden="true" />
              </a>
            </>
          )}
        </span>
      </div>
      <span className={"form-status " + state}>{state}</span>
      <div className="actions">
        <button disabled={busy} aria-label={`Editar ${title}`} onClick={() => library.open(row.id)}>
          <PenLine />
          Editar
        </button>
        {row.version > 0 && (
          <button disabled={busy} aria-label={`Resultados de ${title}`} onClick={() => library.openResults(row.id)}>
            <ChartNoAxesColumn />
            Resultados
          </button>
        )}
      </div>
      {row.slug && (
        <div className="actions">
          <button disabled={busy} aria-label={`Copiar enlace de ${title}`} onClick={() => void library.copyLink(row)}>
            <Link />
            Copiar enlace
          </button>
          <button disabled={busy} aria-label={`${row.closed ? "Reabrir" : "Cerrar"} ${title}`} onClick={() => void library.toggleClosed(row)}>
            {row.closed ? <LockKeyholeOpen /> : <LockKeyhole />}
            {row.closed ? "Reabrir" : "Cerrar"}
          </button>
        </div>
      )}
      {(!row.version || row.closed) && (
        <button className="danger" disabled={busy} onClick={() => library.confirmRemove(row)}>
          <Trash2 /> {row.closed ? "Eliminar formulario" : "Eliminar borrador"}
        </button>
      )}
    </article>
  );
}
