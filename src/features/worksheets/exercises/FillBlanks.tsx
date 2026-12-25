import type { WorksheetExercise } from "../../../../shared/worksheet-contract.ts";

type Props = {
  exercise: Extract<WorksheetExercise, { kind: "fill_blanks" }>;
  answers: Record<string, string>;
  update: (answers: Record<string, string>) => void;
  readOnly?: boolean;
};

export function FillBlanks({ exercise, answers, update, readOnly }: Props) {
  const holes = exercise.parts.filter((part) => typeof part !== "string");

  function fill(hole: string, option: string) {
    const next = { ...answers, [hole]: option };
    if (!option) delete next[hole];
    update(next);
  }

  return (
    <div className="worksheet-exercise worksheet-cloze">
      {exercise.parts.map((part) =>
        typeof part === "string" ? (
          part
        ) : (
          <select
            key={part.id}
            className={answers[part.id] ? "is-filled" : undefined}
            aria-label={`Hueco ${holes.indexOf(part) + 1} de ${holes.length}`}
            disabled={readOnly}
            value={answers[part.id] ?? ""}
            onChange={(event) => fill(part.id, event.target.value)}
          >
            <option value="">Elegí…</option>
            {exercise.options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        ),
      )}
    </div>
  );
}
