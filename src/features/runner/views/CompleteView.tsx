import { Check, ShieldX } from "lucide-react";
import type { RunnerController } from "../useRunner";

export function CompleteView({ runner, live, worksheet }: { runner: RunnerController; live: boolean; worksheet: boolean }) {
  const { focus, focusLosses, studentName } = runner;
  const abandoned = runner.phase === "abandoned";
  return (
    <section
      className={`runner-complete${abandoned ? " is-abandoned" : ""}`}
    >
      <span
        className={`completion-mark${abandoned ? " completion-mark-alert" : ""}`}
      >
        {abandoned ? (
          <ShieldX size={28} aria-hidden="true" />
        ) : (
          <Check size={28} aria-hidden="true" />
        )}
      </span>
      <h1 tabIndex={-1} ref={focus}>
        {abandoned
          ? "La ficha se cerró"
          : live
            ? worksheet
              ? "Entrega enviada"
              : "Gracias por participar."
            : "Fin de la vista previa"}
      </h1>
      <p>
        {abandoned
          ? `Saliste de la ficha ${focusLosses} veces. Se entregó lo que habías respondido hasta ahí.`
          : live
            ? worksheet
              ? `${studentName}, tu ficha quedó registrada. Tu docente va a recibir tus respuestas.`
              : "Tu respuesta se envió correctamente. Ya podés cerrar esta página."
            : "Este recorrido fue de prueba. No se envió ninguna respuesta."}
      </p>
      {abandoned && (
        <p className="completion-note">
          Tu docente va a ver que se cerró antes de terminar. Avisale si necesitás completarla.
        </p>
      )}
      {!abandoned && live && worksheet && (
        <p className="completion-note">Ya podés cerrar esta página.</p>
      )}
    </section>
  );
}
