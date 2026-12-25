import type { CSSProperties, SyntheticEvent } from "react";
import type { Draft } from "../../models/forms";
import { appName } from "../../config";
import { contrast } from "../../utils/contrast";
import { IntegrityWarning } from "./IntegrityWarning";
import type { Attempt } from "./attempt";
import { RunnerProgress } from "./RunnerProgress";
import { usePageTheme } from "./usePageTheme";
import { useRunner } from "./useRunner";
import { BlockedView } from "./views/BlockedView";
import { CompleteView } from "./views/CompleteView";
import { CoverView } from "./views/CoverView";
import { QuestionView } from "./views/QuestionView";
import { ReviewView } from "./views/ReviewView";

type Props = {
  draft: Draft;
  slug?: string;
  version?: number;
  mobile?: boolean;
  requiresStudentName?: boolean;
  saved?: Attempt;
  onRestart?: () => void;
};

const prevent = (event: SyntheticEvent) => event.preventDefault();

export function Runner({ draft, slug, version = 0, mobile = false, requiresStudentName: worksheet = false, saved, onRestart }: Props) {
  const runner = useRunner({ draft, slug, version, requiresStudentName: worksheet, saved });
  const { phase, index, list, studentName, question } = runner;
  const { theme } = draft;
  const total = list.length;
  const answering = phase === "question" || phase === "review";
  const done = phase === "submitted" || phase === "abandoned";
  const live = Boolean(slug);
  const resumed = Object.keys(saved?.state.answers ?? {}).length > 0;
  usePageTheme(live, draft.title, theme.background);
  const background = theme.image
    ? `linear-gradient(${theme.background}db,${theme.background}db),url(${runner.image(theme.image)})`
    : undefined;
  const className = [
    "runner",
    live && "runner-protected",
    mobile && "mobile",
    worksheet && "runner-worksheet",
    phase === "cover" && "runner-cover-view",
  ].filter(Boolean).join(" ");
  const style = {
    backgroundColor: theme.background,
    backgroundImage: background,
    fontFamily: theme.font + ", sans-serif",
    "--accent": theme.accent,
    "--runner-bg": theme.background,
    "--ink": background ? "#202e29" : contrast(theme.background),
    "--button-text": contrast(theme.accent),
  } as CSSProperties;

  return (
    <main
      className={className}
      style={style}
      {...(live && { onContextMenu: prevent, onCopy: prevent, onCut: prevent, onDragStart: prevent })}
    >
      <header>
        <span className="mark" aria-hidden="true">
          F
        </span>
        <span className="runner-doc-title">{draft.title}</span>
        {worksheet && answering && (
          <span className="runner-student" title={studentName}>
            {studentName}
          </span>
        )}
        {!live && <span className="preview-badge">Vista previa</span>}
      </header>

      {runner.integrityWarning !== null && (
        <IntegrityWarning count={runner.integrityWarning} onDismiss={runner.dismissIntegrityWarning} />
      )}
      {worksheet && answering && (
        <RunnerProgress index={index} total={total} reviewing={phase === "review"} />
      )}

      {resumed && answering && (
        <div className="runner-resumed" role="status">
          <span>Recuperamos las respuestas que no habías enviado.</span>
          <button type="button" disabled={runner.busy} onClick={onRestart}>
            Empezar de nuevo
          </button>
        </div>
      )}

      {done ? (
        <CompleteView runner={runner} live={live} worksheet={worksheet} />
      ) : phase === "blocked" ? (
        <BlockedView runner={runner} />
      ) : phase === "review" ? (
        <ReviewView runner={runner} live={live} />
      ) : phase === "cover" ? (
        <CoverView runner={runner} draft={draft} />
      ) : question ? (
        <QuestionView key={question.id} runner={runner} question={question} live={live} worksheet={worksheet} />
      ) : (
        <section>Añadí una pregunta para ver el recorrido.</section>
      )}

      <footer>
        <span>{appName}</span>
        {worksheet ? (
          <span>
            {done
              ? "Entrega completada"
              : phase === "review"
                ? "Revisión final"
                : phase === "cover"
                  ? `${total} bloques`
                  : studentName}
          </span>
        ) : (
          <>
            <span>{done ? "Completado" : `${index} de ${total} completadas`}</span>
            <progress aria-label="Preguntas completadas" max={total || 1} value={done ? total : index} />
          </>
        )}
      </footer>
    </main>
  );
}
