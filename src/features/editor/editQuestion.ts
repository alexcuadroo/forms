import { options } from "../../../shared/forms.ts";
import type { Q } from "../../models/forms";

/** Opción renombrada, si el cambio editó exactamente una línea. */
function renamedOption(before: string[], after: string[]) {
  if (before.length !== after.length) return undefined;
  const changed = before.flatMap((option, i) => (option === after[i] ? [] : [i]));
  if (changed.length !== 1) return undefined;
  const from = before[changed[0]], to = after[changed[0]];
  // Con textos repetidos no se sabe a cuál apuntaba la clave o la condición.
  if (!from.trim() || !to.trim() || before.indexOf(from) !== before.lastIndexOf(from)) return undefined;
  return { from, to };
}

/**
 * Aplica un cambio a una pregunta y mantiene lo que depende de ella: al
 * corregir el texto de una opción, la siguen la respuesta correcta y las
 * condiciones de las preguntas posteriores. `keyLost` avisa que la respuesta
 * correcta ya no existe.
 */
export function editQuestion(questions: Q[], at: number, patch: Partial<Q>) {
  const current = questions[at];
  const next = { ...current, ...patch };
  if (patch.type && patch.type !== current.type) {
    next.grading = undefined;
    next.exercise = undefined;
  }
  const renamed = patch.options && renamedOption(current.options, patch.options);
  if (renamed && next.grading?.kind === "exact" && next.grading.value === renamed.from)
    next.grading = { ...next.grading, value: renamed.to };

  let keyLost = false;
  if (next.grading?.kind === "exact") {
    const { value } = next.grading;
    // Debe quedar exactamente una: con dos iguales no se sabe cuál era.
    keyLost = options(next).filter((option) => option === value).length !== 1;
    if (keyLost) next.grading = undefined;
  }

  return {
    keyLost,
    questions: questions.map((question, i) => {
      if (i === at) return next;
      if (!renamed || !question.rules.some((r) => r.source === current.id && r.value === renamed.from))
        return question;
      return {
        ...question,
        rules: question.rules.map((r) =>
          r.source === current.id && r.value === renamed.from ? { ...r, value: renamed.to } : r),
      };
    }),
  };
}
