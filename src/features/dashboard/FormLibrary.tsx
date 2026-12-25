import { ChartNoAxesColumn, FileText, FolderOpen, Globe, Plus } from "lucide-react";
import { FormRow } from "./FormRow";
import { SearchField } from "./SearchField";
import { StorageMeter } from "./StorageMeter";
import { statusFilters, type StatusFilter } from "./formStatus";
import type { Library } from "./useLibrary";
import { filterLibrary, type FilterState } from "./libraryFilters";

const filterLabels: Record<StatusFilter, string> = {
  Todos: "Todos",
  Publicado: "Publicados",
  Borrador: "Borradores",
  Cerrado: "Cerrados",
};

export function FormLibrary({ library, filters }: { library: Library; filters: FilterState }) {
  const { data, rows, failed, reload, busy, create } = library;
  const { search, setSearch, filter, setFilter, clear, found, counts, published, responses } = filterLibrary(rows, filters);
  const stats = [
    [FileText, "Formularios", rows.length],
    [Globe, "En recepción", published],
    [ChartNoAxesColumn, "Respuestas", responses],
  ] as const;
  return (
    <>
      <div className="bar heading">
        <div>
          <h1>Mis formularios</h1>
        </div>
        <button className="primary" disabled={busy || !data} onClick={() => void create()}>
          <Plus />
          Crear formulario
        </button>
      </div>
      <div className="stats">
        {stats.map(([Icon, title, value]) => (
          <div key={title}>
            <Icon />
            <span>{title}</span>
            <strong>{data ? value : "—"}</strong>
          </div>
        ))}
      </div>
      <div className="bar library">
        <div>
          <h2>Biblioteca</h2>
          <p className="library-count">
            {data ? `${found.length} de ${rows.length} formularios` : "Tus formularios"}
          </p>
        </div>
        <SearchField label="Buscar formulario" value={search} onChange={setSearch} />
      </div>
      <nav aria-label="Filtrar formularios">
        {statusFilters.map((value) => (
          <button
            key={value}
            aria-pressed={value === filter}
            className={value === filter ? "active" : ""}
            onClick={() => setFilter(value)}
          >
            {filterLabels[value]}
            {data && <span className="filter-count">{counts[value]}</span>}
          </button>
        ))}
      </nav>
      {failed && <button onClick={reload}>Volver a cargar la biblioteca</button>}
      {!data && !failed && <p role="status">Cargando formularios…</p>}
      {data && !found.length && (
        <div className="empty">
          <FolderOpen size={38} />
          <h2>{rows.length ? "Sin coincidencias" : "Tu biblioteca está vacía"}</h2>
          <p>
            {rows.length
              ? "Probá con otra búsqueda o filtro."
              : "Creá tu primer formulario para empezar a recibir respuestas."}
          </p>
          {rows.length > 0 && <button onClick={clear}>Limpiar búsqueda y filtros</button>}
        </div>
      )}
      <div className="form-list">
        {found.map((row) => <FormRow key={row.id} row={row} library={library} />)}
      </div>
      {data && <StorageMeter storage={data.storage} className="storage" />}
    </>
  );
}
