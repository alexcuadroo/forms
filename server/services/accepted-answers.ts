import { answerError, questionVisible } from "../../shared/forms.ts";
import type { Answers, Question } from "../../shared/forms.ts";
import { fail } from "../errors.ts";

/**
 * Respuestas que se guardan: solo las de preguntas visibles. Una entrega normal
 * rechaza el envío ante un error; un cierre anticipado (`partial`) omite lo que
 * falte o no sea válido y conserva el resto.
 */
export function acceptedAnswers(questions: Question[], answers: Answers, partial = false): Answers {
  const clean: Answers = {};
  const shown = new Set<string>();
  for (const q of questions) {
    if (!questionVisible(q, shown, clean)) continue;
    shown.add(q.id);
    if (q.type === "info") continue;
    const value = answers[q.id];
    const known =
      value === undefined ||
      typeof value === "string" ||
      (q.type === "multi" && Array.isArray(value)) ||
      q.type === "exercise";
    const error = known ? answerError(q, value) : "Respuesta inválida.";
    if (error) {
      if (partial) continue;
      fail(400, error);
    }
    if (value !== undefined && value !== "") clean[q.id] = value;
  }
  return clean;
}

export const isAnswers = (value: unknown): value is Answers =>
  value !== null && typeof value === "object" && !Array.isArray(value);
