import { answerError, visible } from "../../../shared/forms.ts";
import type { Answer, Answers, Draft, Q } from "../../models/forms";

export type RunnerState = {
  /**
   * cover: identificación · question: recorrido · review: revisión final ·
   * blocked: cierre por salidas en curso o fallido · submitted / abandoned: fin.
   */
  phase: "cover" | "question" | "review" | "blocked" | "submitted" | "abandoned";
  index: number;
  /** Se está editando una respuesta desde la revisión. */
  fromReview: boolean;
  answers: Answers;
  /** Nombre original de cada archivo, por pregunta. */
  names: Record<string, string>;
  studentName: string;
  error: string;
};

export type RunnerAction =
  | { type: "name"; value: string }
  | { type: "start" }
  | { type: "answer"; id: string; value: Answer; questions: Q[]; filename?: string }
  | { type: "goTo"; index: number; fromReview?: boolean; error?: string }
  | { type: "cover" }
  | { type: "review" }
  | { type: "fail"; error: string }
  | { type: "block" }
  | { type: "finish"; phase: "submitted" | "abandoned" };

export const initialRunner = (requiresStudentName: boolean): RunnerState => ({
  phase: requiresStudentName ? "cover" : "question",
  index: 0,
  fromReview: false,
  answers: {},
  names: {},
  studentName: "",
  error: "",
});

/** Respuestas tras un cambio, sin las de preguntas que dejaron de verse. */
export function answersAfter(questions: Q[], answers: Answers, id: string, value: Answer): Answers {
  const next = { ...answers, [id]: value };
  const shown = new Set(visible(questions, next).map((q) => q.id));
  return Object.fromEntries(Object.entries(next).filter(([key]) => shown.has(key)));
}

/** Completa el protocolo de un enlace pegado sin él. */
export function normalizedAnswer(q: Q, value: Answer | undefined) {
  if (q.type !== "url" || typeof value !== "string") return value;
  const url = value.trim();
  return /^[^\s/:]+\.[^\s:]+$/.test(url) ? "https://" + url : url;
}

export function normalizedAnswers(questions: Q[], answers: Answers): Answers {
  return Object.fromEntries(
    questions.flatMap((q) => {
      const value = normalizedAnswer(q, answers[q.id]);
      return value === undefined ? [] : [[q.id, value]];
    }),
  );
}

/** Archivos subidos que un cambio de respuestas dejó sin usar. */
export function droppedFiles(questions: Q[], before: Answers, after: Answers) {
  return questions.flatMap(({ id, type }) => {
    const file = before[id];
    return type === "file" && typeof file === "string" && file && file !== after[id] ? [file] : [];
  });
}

export function firstIssue(draft: Draft, answers: Answers) {
  for (const [index, q] of visible(draft.questions, answers).entries()) {
    const error = answerError(q, answers[q.id]);
    if (error) return { index, error };
  }
  return undefined;
}

export function runnerReducer(state: RunnerState, action: RunnerAction): RunnerState {
  switch (action.type) {
    case "name":
      return { ...state, studentName: action.value, error: "" };
    case "start":
      return { ...state, phase: "question", index: 0, error: "" };
    case "answer":
      return {
        ...state,
        error: "",
        answers: answersAfter(action.questions, state.answers, action.id, action.value),
        names: action.filename === undefined ? state.names : { ...state.names, [action.id]: action.filename },
      };
    case "goTo":
      return {
        ...state,
        phase: "question",
        index: action.index,
        fromReview: action.fromReview ?? false,
        error: action.error ?? "",
      };
    case "cover":
      return { ...state, phase: "cover", fromReview: false, error: "" };
    case "review":
      return { ...state, phase: "review", fromReview: false, error: "" };
    case "fail":
      return { ...state, error: action.error };
    case "block":
      return { ...state, phase: "blocked", fromReview: false, error: "" };
    case "finish":
      return { ...state, phase: action.phase, error: "" };
  }
}
