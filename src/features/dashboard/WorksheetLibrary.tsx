import {
  AlertTriangle,
  BookOpen,
  ChartNoAxesColumn,
  Database,
  Globe,
  Puzzle,
  Search,
  Sparkles,
} from 'lucide-react';
import { status } from './formStatus';
import { WorksheetCard } from './WorksheetCard';
import type { Dashboard, Row } from './types';
import type { useDashboard } from './useDashboard';

const filters = [
  { value: 'Todos', label: 'Todas' },
  { value: 'Publicado', label: 'Publicadas' },
  { value: 'Borrador', label: 'Borradores' },
  { value: 'Cerrado', label: 'Cerradas' },
];

type Actions = Pick<
  ReturnType<typeof useDashboard>,
  'busy' | 'openForm' | 'copyLink' | 'toggleClosed' | 'results' | 'ask' | 'deleteForm'
>;

export function WorksheetLibrary({
  data,
  rows,
  found,
  failed,
  reload,
  search,
  find,
  filter,
  filterBy,
  actions,
  usedBytes,
}: {
  data?: Dashboard;
  rows: Row[];
  found: Row[];
  failed: boolean;
  reload: () => void;
  search: string;
  find: (value: string) => void;
  filter: string;
  filterBy: (value: string) => void;
  actions: Actions;
  usedBytes: number;
}) {
  const published = rows.filter((row) => row.version && !row.closed).length;
  const responses = rows.reduce((total, row) => total + row.responses, 0);
  const blocks = rows.reduce((total, row) => total + row.questions, 0);
  const summary = [
    [BookOpen, 'fichas', rows.length],
    [Globe, 'publicadas', published],
    [ChartNoAxesColumn, 'entregas', responses],
    [Puzzle, 'bloques', blocks],
  ] as const;
  const counts = new Map(
    filters.map(({ value }) => [
      value,
      value === 'Todos' ? rows.length : rows.filter((row) => status(row) === value).length,
    ]),
  );
  return (
    <section className="worksheet-library" aria-labelledby="worksheet-title">
      <div className="worksheet-heading">
        <div>
          <h1 id="worksheet-title">Fichas digitales</h1>
          <p>Lecturas, consignas y ejercicios interactivos para compartir con tus grupos.</p>
        </div>
        <aside className="worksheet-note">
          <Sparkles aria-hidden="true" />
          <p>
            Las fichas se crean en <strong>DeCabeza</strong> y llegan solas a esta
            biblioteca.
          </p>
        </aside>
      </div>

      <div className="worksheet-summary" role="group" aria-label="Resumen de fichas">
        {summary.map(([Icon, label, value]) => (
          <div key={label}>
            <Icon aria-hidden="true" />
            <strong>{data ? value : '—'}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="worksheet-library-head">
        <div>
          <h2>Biblioteca</h2>
          <p>
            {data
              ? `${found.length} de ${rows.length} ${rows.length === 1 ? 'ficha' : 'fichas'}`
              : 'Tus fichas'}
          </p>
        </div>
        <search>
          <label className="search">
            <Search aria-hidden="true" />
            <input
              placeholder="Buscar ficha"
              type="search"
              aria-label="Buscar ficha"
              value={search}
              onChange={(event) => find(event.target.value)}
            />
          </label>
        </search>
      </div>

      <nav className="worksheet-filters" aria-label="Filtrar fichas">
        {filters.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === filter}
            className={value === filter ? 'active' : ''}
            onClick={() => filterBy(value)}
          >
            <span>{label}</span>
            <b>{data ? counts.get(value) : '—'}</b>
          </button>
        ))}
      </nav>

      {failed && (
        <div className="worksheet-alert" role="alert">
          <AlertTriangle aria-hidden="true" />
          <div>
            <strong>No pudimos cargar tus fichas</strong>
            <p>Revisá tu conexión e intentá de nuevo.</p>
          </div>
          <button onClick={reload}>Reintentar</button>
        </div>
      )}

      {!data && !failed && <WorksheetSkeleton />}

      {data && !found.length && (
        <div className={`worksheet-empty ${rows.length ? 'is-filtered' : ''}`}>
          <div className="worksheet-empty-sheet" aria-hidden="true">
            <BookOpen />
            <span />
            <span />
            <span />
          </div>
          <h2>{rows.length ? 'Sin coincidencias' : 'Tu biblioteca de fichas está vacía'}</h2>
          <p>
            {rows.length
              ? 'Probá con otra búsqueda o cambiá el filtro.'
              : 'Enviá una ficha desde DeCabeza y va a aparecer acá, lista para editar y publicar.'}
          </p>
          {rows.length > 0 && (
            <button
              onClick={() => {
                find('');
                filterBy('Todos');
              }}
            >
              Limpiar búsqueda y filtros
            </button>
          )}
        </div>
      )}

      {data && found.length > 0 && (
        <div className="worksheet-cards">
          {found.map((row) => (
            <WorksheetCard key={row.id} r={row} actions={actions} />
          ))}
        </div>
      )}

      {data && (
        <footer className="worksheet-storage">
          <Database aria-hidden="true" />
          <strong>Almacenamiento</strong>
          <progress
            aria-label="Almacenamiento utilizado"
            value={usedBytes}
            max={Number(data.storage.quota)}
          />
          <span>
            {(usedBytes / 1e6).toLocaleString('es-UY', { maximumFractionDigits: 1 })} MB
            de {data.storage.quota / 1e6} MB
          </span>
        </footer>
      )}
    </section>
  );
}

function WorksheetSkeleton() {
  return (
    <>
      <div className="worksheet-cards" aria-hidden="true">
        {[0, 1].map((item) => (
          <article className="worksheet-card is-skeleton" key={item}>
            <span className="skeleton-chip" />
            <span className="skeleton-title" />
            <span className="skeleton-line" />
            <span className="skeleton-line short" />
            <span className="skeleton-button" />
          </article>
        ))}
      </div>
      <p className="visually-hidden" role="status">
        Cargando fichas…
      </p>
    </>
  );
}
