import type { CSSProperties } from 'react';
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  FileText,
  Link,
  LockKeyhole,
  LockKeyholeOpen,
  Trash2,
} from 'lucide-react';
import { status } from './formStatus';
import { contrast } from '../../utils/contrast';
import { CompositionChips } from '../worksheets/Composition';
import { updatedLabel, updatedTitle } from './worksheetTime';
import type { Row } from './types';
import type { useDashboard } from './useDashboard';

type Actions = Pick<
  ReturnType<typeof useDashboard>,
  'busy' | 'openForm' | 'copyLink' | 'toggleClosed' | 'results' | 'ask' | 'deleteForm'
>;

export function WorksheetCard({ r, actions }: { r: Row; actions: Actions }) {
  const { busy, openForm, copyLink, toggleClosed, results, ask, deleteForm } = actions;
  const title = r.title || 'Ficha sin título';
  const label = status(r);
  const statusText =
    label === 'Publicado' ? 'Publicada' : label === 'Cerrado' ? 'Cerrada' : label;
  return (
    <article
      className={`worksheet-card status-${label}`}
      style={
        r.accent
          ? ({
              '--sheet-accent': r.accent,
              '--sheet-button-text': contrast(r.accent),
            } as CSSProperties)
          : undefined
      }
    >
      <div className="worksheet-card-top">
        <span className={`form-status ${label}`}>{statusText}</span>
        <time dateTime={r.updated} title={updatedTitle(r.updated)}>
          Editada {updatedLabel(r.updated)}
        </time>
      </div>
      <div className="worksheet-card-heading">
        <span className="worksheet-card-mark" aria-hidden="true">
          <FileText />
        </span>
        <div>
          <h3>{title}</h3>
          <p>
            {r.questions} {r.questions === 1 ? 'bloque' : 'bloques'} · {r.responses}{' '}
            {r.responses === 1 ? 'entrega' : 'entregas'}
          </p>
        </div>
      </div>
      <CompositionChips
        blocks={r.blocks}
        limit={5}
        className="worksheet-card-chips"
      />
      <div className="worksheet-card-actions">
        <button
          className="primary worksheet-open"
          disabled={busy}
          onClick={() => void openForm(r.id)}
        >
          {r.version ? 'Abrir ficha' : 'Continuar edición'}
          <ArrowUpRight aria-hidden="true" />
        </button>
        {r.version > 0 && (
          <button disabled={busy} onClick={() => results(r)}>
            <ChartNoAxesColumn aria-hidden="true" />
            Entregas
          </button>
        )}
        <span className="worksheet-card-tools">
          {r.slug && (
            <>
              <button
                aria-label="Copiar enlace"
                title="Copiar enlace"
                disabled={busy}
                onClick={() => void copyLink(r)}
              >
                <Link aria-hidden="true" />
              </button>
              <button
                aria-label={r.closed ? 'Reabrir ficha' : 'Cerrar ficha'}
                title={r.closed ? 'Reabrir ficha' : 'Cerrar ficha'}
                disabled={busy}
                onClick={() => void toggleClosed(r)}
              >
                {r.closed ? (
                  <LockKeyholeOpen aria-hidden="true" />
                ) : (
                  <LockKeyhole aria-hidden="true" />
                )}
              </button>
            </>
          )}
          {(!r.version || r.closed) && (
            <button
              className="danger-icon"
              aria-label={`Eliminar ${title}`}
              title={r.closed ? 'Eliminar ficha cerrada' : 'Eliminar borrador'}
              disabled={busy}
              onClick={() =>
                ask({
                  title: r.closed ? '¿Eliminar ficha cerrada?' : '¿Eliminar borrador?',
                  description: r.closed
                    ? `Se eliminarán permanentemente «${title}», sus versiones, sus archivos y todas sus entregas (${r.responses}).`
                    : `Se eliminarán «${title}» y sus archivos de forma permanente.`,
                  acceptLabel: r.closed ? 'Eliminar ficha' : 'Eliminar borrador',
                  onAccept: () => void deleteForm(r),
                })
              }
            >
              <Trash2 aria-hidden="true" />
            </button>
          )}
        </span>
      </div>
    </article>
  );
}
