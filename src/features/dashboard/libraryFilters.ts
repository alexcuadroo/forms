import { searchable } from "../../utils/searchable";
import { status, statusFilters, type StatusFilter } from "./formStatus";
import type { Row } from "./types";

export type Filters = { search: string; filter: StatusFilter };
export const noFilters: Filters = { search: "", filter: "Todos" };
/** El panel guarda los filtros para que sigan ahí al volver del editor. */
export type FilterState = [filters: Filters, change: (filters: Filters) => void];

export function filterLibrary(rows: Row[], [filters, change]: FilterState) {
  const { search, filter } = filters;
  const query = searchable(search);
  return {
    search,
    setSearch: (value: string) => change({ ...filters, search: value }),
    filter,
    setFilter: (value: StatusFilter) => change({ ...filters, filter: value }),
    clear: () => change(noFilters),
    found: rows.filter((row) =>
      searchable(row.title).includes(query) &&
      (filter === "Todos" || status(row) === filter)),
    counts: Object.fromEntries(statusFilters.map((value) => [
      value,
      value === "Todos" ? rows.length : rows.filter((row) => status(row) === value).length,
    ])) as Record<StatusFilter, number>,
    published: rows.filter((row) => status(row) === "Publicado").length,
    responses: rows.reduce((total, row) => total + row.responses, 0),
  };
}
