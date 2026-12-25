import type { Row } from "./types";

export type Status = "Borrador" | "Publicado" | "Cerrado";
export type StatusFilter = "Todos" | Status;
export const statusFilters: StatusFilter[] = ["Todos", "Publicado", "Borrador", "Cerrado"];

export const status = (row: Row): Status => !row.version ? "Borrador" : row.closed ? "Cerrado" : "Publicado";
