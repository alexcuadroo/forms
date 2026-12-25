import { ShieldX } from "lucide-react";
import { LoadingSpinner } from "../../../components/LoadingSpinner";
import type { RunnerController } from "../useRunner";

/** El cierre por salidas está en curso o no se pudo registrar. */
export function BlockedView({ runner }: { runner: RunnerController }) {
  const { abandon, error, focus, focusLosses } = runner;
  return (
    <section className="runner-question integrity-blocked">
      <span className="integrity-blocked-mark" aria-hidden="true">
        <ShieldX />
      </span>
      <h1 tabIndex={-1} ref={focus}>
        {error ? "No pudimos cerrar la ficha" : "La ficha se cerró"}
      </h1>
      {error ? (
        <>
          <p>
            Saliste de la ficha repetidamente y no pudimos registrar el
            cierre.
          </p>
          <p role="alert" className="answer-error">
            {error}
          </p>
          <div className="actions">
            <button className="primary" onClick={() => void abandon(focusLosses)}>
              Reintentar
            </button>
          </div>
        </>
      ) : (
        <p className="integrity-blocked-status" role="status">
          <LoadingSpinner label="Cerrando la ficha" />
          Cerrando la ficha…
        </p>
      )}
    </section>
  );
}
