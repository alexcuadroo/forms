import type { CSSProperties } from "react";

export function RunnerProgress({ index, total, reviewing }: { index: number; total: number; reviewing: boolean }) {
  const completed = reviewing ? total : index;
  const percent = Math.round(((reviewing ? total : index + 1) / Math.max(1, total)) * 100);
  return (
    <div className="runner-progress">
      <div className="runner-progress-label">
        <span>{reviewing ? "Revisión final" : `Paso ${index + 1} de ${total}`}</span>
        <span>{percent}%</span>
      </div>
      {total <= 40 ? (
        <div className="runner-step-track" style={{ "--steps": total } as CSSProperties} aria-hidden="true">
          {Array.from({ length: total }, (_, step) => (
            <span key={step} className={step < completed ? "done" : step === completed ? "current" : ""} />
          ))}
        </div>
      ) : (
        <progress aria-label="Progreso de la ficha" max={total} value={completed} />
      )}
    </div>
  );
}
