import type { WorksheetExercise } from "../../../../shared/worksheet-contract.ts";

type Props = {
  exercise: Extract<WorksheetExercise, { kind: "match_columns" }>;
  answers: Record<string, string>;
  update: (answers: Record<string, string>) => void;
  readOnly?: boolean;
};

const letter = (index: number) => (index < 26 ? String.fromCharCode(65 + index) : String(index + 1));

export function MatchColumns({ exercise, answers, update, readOnly }: Props) {
  const { left, right } = exercise;
  const used = new Set(Object.values(answers));

  /** Elegir una definición ya usada la mueve: no hace falta liberarla antes. */
  function match(item: string, option: string) {
    const next = Object.fromEntries(Object.entries(answers).filter(([key, value]) => key !== item && value !== option));
    if (option) next[item] = option;
    update(next);
  }

  return (
    <div className="worksheet-exercise worksheet-match">
      <ul className="worksheet-definitions" aria-label="Definiciones">
        {right.map((option, index) => (
          <li key={option.id} className={used.has(option.id) ? "is-used" : undefined}>
            <strong>{letter(index)}</strong>
            <span>{option.label}</span>
          </li>
        ))}
      </ul>
      <div className="worksheet-pairs">
        {left.map((item) => (
          <label key={item.id}>
            <span>{item.label}</span>
            <select
              disabled={readOnly}
              value={answers[item.id] ?? ""}
              onChange={(event) => match(item.id, event.target.value)}
            >
              <option value="">Elegí una definición</option>
              {right.map((option, index) => (
                <option key={option.id} value={option.id}>
                  {letter(index)}. {option.label}
                  {used.has(option.id) && answers[item.id] !== option.id ? " (ya usada)" : ""}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}
