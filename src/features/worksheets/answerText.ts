import { clueCells, foundWords, segmentCells } from "../../../shared/worksheet-exercises.ts";
import type { Answer, Q } from "../../models/forms";

/** Respuesta en palabras, como la leen el estudiante, el docente y el CSV. */
export function answerText({ exercise }: Q, value: Answer | undefined) {
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    if (exercise?.kind === "sentence_order")
      return value.map((id) => exercise.tokens.find((token) => token.id === id)?.label ?? id).join(" ");
    if (exercise?.kind === "word_search") {
      const words = new Map([...foundWords(exercise, value)].map(([word, segment]) => [segment, word]));
      return value.map((segment) => words.get(segment) ?? `${lettersIn(exercise.grid, segment)} (no está en la lista)`).join(" · ");
    }
    return value.join(", ");
  }
  switch (exercise?.kind) {
    case "fill_blanks":
      return exercise.parts
        .flatMap((part) =>
          typeof part === "string" || !value[part.id]
            ? []
            : [exercise.options.find((option) => option.id === value[part.id])?.label ?? value[part.id]],
        )
        .join(" · ");
    case "match_columns":
      return exercise.left
        .flatMap(({ id, label }) =>
          value[id] ? [`${label} → ${exercise.right.find((option) => option.id === value[id])?.label ?? value[id]}`] : [],
        )
        .join("\n");
    case "crossword":
      return exercise.clues
        .flatMap((clue) => {
          const cells = clueCells(clue);
          if (!cells.some((cell) => value[cell])) return [];
          const word = cells.map((cell) => value[cell] || "_").join("");
          return [`${clue.number} ${clue.direction === "across" ? "Horizontal" : "Vertical"}: ${word}`];
        })
        .join("\n");
    default:
      return "";
  }
}

function lettersIn(grid: string[], segment: string) {
  return segmentCells(grid, segment)
    .map((cell) => {
      const [r, c] = cell.split(",").map(Number);
      return grid[r][c];
    })
    .join("");
}
