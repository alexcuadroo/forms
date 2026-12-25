import { choice, options } from "../../../shared/forms.ts";
import type { Draft } from "../../models/forms";
import { searchable } from "../../utils/searchable";
import type { ResultRow, ResultsData } from "./types";

export const sorts = {
  recent: "Más recientes",
  oldest: "Más antiguos",
  name: "Por nombre",
  score: "Menor puntaje",
} as const;
export type Sort = keyof typeof sorts;
export type ResultFilters = {
  search: string;
  version: string;
  onlyFiles: boolean;
  /** `pregunta:opción`, o vacío. */
  answer: string;
  sort: Sort;
};
export const noResultFilters: ResultFilters = { search: "", version: "", onlyFiles: false, answer: "", sort: "recent" };
export const isFiltered = ({ search, version, onlyFiles, answer }: ResultFilters) =>
  Boolean(search.trim() || version || onlyFiles || answer);

/** Quién respondió: el nombre de la ficha o la primera respuesta breve. */
export function respondent(row: ResultRow, draft?: Draft) {
  if (row.student_name) return row.student_name;
  const name = draft?.questions.find((q) => q.type === "short" && row.answers[q.id]);
  return name ? String(row.answers[name.id]) : "";
}

/** Preguntas con opciones de todas las versiones, para filtrar por grupo, turno, etc. */
export function choiceQuestions({ versions }: ResultsData) {
  const found = new Map<string, { id: string; title: string; options: Set<string> }>();
  for (const { body } of versions)
    for (const q of body.questions) {
      if (!choice(q.type)) continue;
      const entry = found.get(q.id) ?? { id: q.id, title: q.title, options: new Set<string>() };
      for (const option of options(q)) entry.options.add(option);
      found.set(q.id, entry);
    }
  return [...found.values()];
}

const picked = (answer: unknown, option: string) => (Array.isArray(answer) ? answer.includes(option) : answer === option);
const ratio = ({ score }: ResultRow) => (score?.total ? score.correct / score.total : Infinity);

export function filterRows(data: ResultsData, filters: ResultFilters, texts: Map<string, string>) {
  const query = searchable(filters.search);
  const files = new Set(data.files.map((file) => file.id));
  const drafts = new Map(data.versions.map((item) => [item.version, item.body]));
  const split = filters.answer.indexOf(":");
  const rows = data.rows.filter((row) =>
    (!filters.version || row.version === Number(filters.version)) &&
    (!filters.onlyFiles || Object.values(row.answers).some((answer) => typeof answer === "string" && files.has(answer))) &&
    (!filters.answer || picked(row.answers[filters.answer.slice(0, split)], filters.answer.slice(split + 1))) &&
    (!query || texts.get(row.id)?.includes(query)));
  const name = (row: ResultRow) => respondent(row, drafts.get(row.version));
  const time = (row: ResultRow) => Date.parse(row.created);
  switch (filters.sort) {
    case "recent": return rows.sort((a, b) => time(b) - time(a));
    case "oldest": return rows.sort((a, b) => time(a) - time(b));
    // Sin nombre, al final.
    case "name": return rows.sort((a, b) => Number(!name(a)) - Number(!name(b)) || name(a).localeCompare(name(b), "es"));
    case "score": return rows.sort((a, b) => (ratio(a) === ratio(b) ? 0 : ratio(a) - ratio(b)));
  }
}
