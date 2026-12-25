import { useId } from "react";
import { AlertCircle, ArrowRight, ShieldX } from "lucide-react";
import type { Draft } from "../../../models/forms";
import { CompositionChips } from "../../worksheets/Composition";
import { summaryFromQuestions } from "../../worksheets/summary";
import type { RunnerController } from "../useRunner";

export function CoverView({ runner, draft }: { runner: RunnerController; draft: Draft }) {
  const { error, focus, list, setStudentName, start, studentName } = runner;
  const errorId = useId();
  return (
    <section className="runner-question worksheet-cover">
      <div className="worksheet-cover-meta">
        <span>Ficha digital</span>
        <span>{list.length} {list.length === 1 ? "bloque" : "bloques"}</span>
      </div>
      <h1 tabIndex={-1} ref={focus}>
        {draft.title}
      </h1>
      <CompositionChips
        blocks={summaryFromQuestions(draft.questions)}
        limit={7}
        className="worksheet-cover-chips"
      />
      <form
        className="worksheet-identification"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          start();
        }}
      >
        <label>
          <span>Nombre del estudiante</span>
          <input
            className="worksheet-name-input"
            type="text"
            autoComplete="off"
            placeholder="Ej. Lucía Pérez"
            aria-required
            autoCapitalize="words"
            enterKeyHint="go"
            maxLength={240}
            value={studentName}
            aria-invalid={!!error}
            aria-describedby={errorId}
            onChange={(event) => setStudentName(event.target.value)}
          />
          <small>Tu nombre quedará asociado a esta entrega.</small>
        </label>
        <div id={errorId} className="answer-error" role="alert">
          {error && (
            <>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </>
          )}
        </div>
        <div className="actions">
          <button className="primary" type="submit">
            Empezar
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <span className="answer-hint">
            Al finalizar vas a poder revisar tus respuestas.
          </span>
        </div>
        <p className="worksheet-integrity-note">
          <ShieldX aria-hidden="true" />
          <span>
            Quedate en esta pestaña hasta enviar. Cada salida a otra pestaña o
            aplicación queda registrada; <strong>a la tercera, la ficha se
            cierra y se entrega como esté</strong>.
          </span>
        </p>
      </form>
    </section>
  );
}
