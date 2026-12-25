import { useRef } from "react";
import type { WorksheetExercise } from "../../../../shared/worksheet-contract.ts";

type Props = {
  exercise: Extract<WorksheetExercise, { kind: "sentence_order" }>;
  order: string[];
  update: (order: string[]) => void;
  readOnly?: boolean;
};

export function SentenceOrder({ exercise, order, update, readOnly }: Props) {
  const bank = useRef<HTMLDivElement>(null);
  const label = (id: string) => exercise.tokens.find((token) => token.id === id)?.label ?? "";

  function remove(id: string) {
    update(order.filter((item) => item !== id));
    // El botón desaparece: el foco pasa a la misma palabra entre las disponibles.
    bank.current?.querySelector<HTMLElement>(`[data-token="${id}"]`)?.focus();
  }

  return (
    <div className="worksheet-exercise">
      <div className="worksheet-chips worksheet-sentence" role="group" aria-label="Oración armada">
        {order.map((id) => (
          <button type="button" key={id} disabled={readOnly} aria-label={`Quitar ${label(id)}`} onClick={() => remove(id)}>
            {label(id)}
          </button>
        ))}
        {!order.length && <p>Tocá las palabras en orden para armar la oración.</p>}
      </div>
      <p className="visually-hidden" role="status">
        {order.map(label).join(" ")}
      </p>
      <div className="worksheet-chips" ref={bank} role="group" aria-label="Palabras disponibles">
        {exercise.tokens.map(({ id, label }) => {
          const used = order.includes(id);
          return (
            <button
              type="button"
              key={id}
              data-token={id}
              disabled={readOnly}
              aria-pressed={used}
              onClick={() => (used ? remove(id) : update([...order, id]))}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
