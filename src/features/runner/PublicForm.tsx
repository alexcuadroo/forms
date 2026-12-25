import { useState } from "react";
import type { PublishedForm } from "../../../shared/api.ts";
import { useDecision } from "../../components/DecisionDialog";
import { useResource } from "../../hooks/useResource";
import { clearAttempt, readAttempt } from "./attempt";
import { Runner } from "./Runner";

export function PublicForm({ slug }: { slug: string }) {
  const { data, failed, status, reload } = useResource<PublishedForm>("/public/" + slug, { silentStatus: [404, 410] });
  if (status === 410)
    return (
      <Notice title="Este formulario ya no acepta respuestas">
        Quien lo creó cerró la recepción. Si todavía tenés que responder, avisale.
      </Notice>
    );
  if (status === 404)
    return (
      <Notice title="No encontramos este formulario">
        Revisá que el enlace esté completo o pedilo de nuevo a quien te lo compartió.
      </Notice>
    );
  if (data) return <Attempts key={`${slug}:${data.version}`} slug={slug} form={data} />;
  return (
    <main className="shell">
      {failed ? (
        <div className="empty">
          <h1>No pudimos abrir el formulario</h1>
          <p>Comprobá tu conexión e intentá de nuevo.</p>
          <button onClick={reload}>Volver a cargar el formulario</button>
        </div>
      ) : (
        <p role="status">Cargando formulario…</p>
      )}
    </main>
  );
}

function Attempts({ slug, form }: { slug: string; form: PublishedForm }) {
  const { version } = form;
  const ask = useDecision();
  const [attempt, setAttempt] = useState(() => ({ number: 0, saved: readAttempt(slug, version) }));
  return (
    <Runner
      key={attempt.number}
      draft={form.body}
      slug={slug}
      version={version}
      requiresStudentName={form.requiresStudentName}
      saved={attempt.saved}
      onRestart={() =>
        ask({
          title: "¿Empezar de nuevo?",
          description: "Se borran las respuestas que todavía no enviaste.",
          acceptLabel: "Empezar de nuevo",
          onAccept: () => {
            clearAttempt(slug, version);
            setAttempt({ number: attempt.number + 1, saved: undefined });
          },
        })
      }
    />
  );
}

function Notice({ title, children }: { title: string; children: string }) {
  return (
    <main className="runner runner-closed">
      <section>
        <h1>{title}</h1>
        <p>{children}</p>
      </section>
    </main>
  );
}
