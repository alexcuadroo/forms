import { choice, options } from "../../../shared/forms.ts";
import type { ResultRow, ResultVersion } from "../../../shared/api.ts";

/** Conteo por opción de los envíos que se están viendo. */
export function ChoiceSummary({ versions, rows }: { versions: ResultVersion[]; rows: ResultRow[] }) {
  return versions.map(({ version, body }) => {
    const answers = rows.filter((row) => row.version === version).map((row) => row.answers);
    const questions = body.questions.filter((q) => choice(q.type));
    if (!questions.length || !answers.length) return null;
    return (
      <details className="card choice-summary" key={version}>
        <summary>Resumen de opciones{versions.length > 1 && ` · Versión ${version}`}</summary>
        <div className="choice-questions">
          {questions.map((q) => {
            const answered = answers.filter((item) => item[q.id]?.length).length;
            return (
              <section key={q.id}>
                <h3>{q.title}</h3>
                <p className="results-meta">{answered} {answered === 1 ? "respuesta" : "respuestas"}</p>
                <ul>
                  {options(q).map((option) => {
                    const count = answers.filter((item) => {
                      const answer = item[q.id];
                      return Array.isArray(answer) ? answer.includes(option) : answer === option;
                    }).length;
                    return (
                      <li key={option}>
                        <span>{option}</span>
                        <span>{count} · {answered ? Math.round((count / answered) * 100) : 0} %</span>
                        <progress aria-hidden="true" value={count} max={answered || 1} />
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </details>
    );
  });
}
