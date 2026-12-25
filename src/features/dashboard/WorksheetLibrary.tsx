import {
  AlertTriangle,
  BookOpen,
  ChartNoAxesColumn,
  Globe,
  Puzzle,
  Sparkles,
} from 'lucide-react';
import { SearchField } from './SearchField';
import { StorageMeter } from './StorageMeter';
import { WorksheetCard } from './WorksheetCard';
import { statusFilters, type StatusFilter } from './formStatus';
import type { Library } from './useLibrary';
import { filterLibrary, type FilterState } from './libraryFilters';

const filterLabels: Record<StatusFilter, string> = {
  Todos: 'Todas',
  Publicado: 'Publicadas',
  Borrador: 'Borradores',
  Cerrado: 'Cerradas',
};

export function WorksheetLibrary({ library, filters }: { library: Library; filters: FilterState }) {
  const { data, rows, failed, reload } = library;
  const { search, setSearch, filter, setFilter, clear, found, counts, published, responses } =
    filterLibrary(rows, filters);
  const blocks = rows.reduce((total, row) => total + row.questions, 0);
  const summary = [
    [BookOpen, rows.length === 1 ? 'ficha' : 'fichas', rows.length],
    [Globe, published === 1 ? 'publicada' : 'publicadas', published],
    [ChartNoAxesColumn, responses === 1 ? 'entrega' : 'entregas', responses],
    [Puzzle, blocks === 1 ? 'bloque' : 'bloques', blocks],
  ] as const;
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
            Las fichas se crean en <strong>DeCabeza</strong> y se envían desde allí a
            esta biblioteca.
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
        <SearchField label="Buscar ficha" value={search} onChange={setSearch} />
      </div>

      <nav className="worksheet-filters" aria-label="Filtrar fichas">
        {statusFilters.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === filter}
            className={value === filter ? 'active' : ''}
            onClick={() => setFilter(value)}
          >
            <span>{filterLabels[value]}</span>
            <b>{data ? counts[value] : '—'}</b>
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
            <button onClick={clear}>Limpiar búsqueda y filtros</button>
          )}
        </div>
      )}

      {data && found.length > 0 && (
        <div className="worksheet-cards">
          {found.map((row) => (
            <WorksheetCard key={row.id} r={row} library={library} />
          ))}
        </div>
      )}

      {data && (
        <StorageMeter storage={data.storage} className="worksheet-storage" />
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
