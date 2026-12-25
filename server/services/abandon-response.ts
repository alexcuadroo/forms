import { lockKey } from "../database/locks.ts";
import { previousSubmission, insertResponse, attachAnswerFile } from "../repositories/responses.ts";
import { tx } from "../database/connection.ts";
import { fail } from "../errors.ts";
import { uuid } from "../../shared/forms.ts";
import { cleanStudentName } from "../../shared/worksheet-exercises.ts";
import { acceptedAnswers, isAnswers } from "./accepted-answers.ts";
import { discard } from "./file-lifecycle.ts";
import { published } from "../repositories/forms.ts";

/** Cierra una ficha por salidas repetidas y entrega lo respondido hasta ahí. */
export async function abandonResponse(
  slug: string,
  input: { token: string; version: number; answers?: unknown; studentName?: unknown; focusLosses?: unknown },
) {
  if (!input || typeof input !== "object") fail(400, "Envío inválido.");
  const { token, version } = input;
  if (!uuid(token) || !Number.isInteger(version) || version < 1)
    fail(400, "Envío inválido.");
  const focusLosses = Number.isInteger(input.focusLosses)
    ? Math.min(999, Math.max(0, input.focusLosses as number))
    : 0;
  await tx(async (db) => {
    await lockKey(db, token);
    const previous = await previousSubmission(db, token);
    if (previous?.slug === slug) return;
    if (previous) fail(409, "El identificador de envío ya está en uso.");
    const { f, v } = await published(slug, db, version, true);
    if (f.kind !== "worksheet")
      fail(400, "Solo las fichas digitales pueden cerrarse por integridad.");
    const studentName = cleanStudentName(input.studentName);
    if (!studentName)
      fail(400, "Ingresá un nombre válido para el estudiante (hasta 120 caracteres).");
    const answers = acceptedAnswers(v.body.questions, isAnswers(input.answers) ? input.answers : {}, true);
    await insertResponse(db, token, f.id, version, answers, studentName, focusLosses, true);
    // Un archivo vencido no impide el cierre: figura como no disponible.
    for (const q of v.body.questions) {
      const file = answers[q.id];
      if (q.type === "file" && typeof file === "string") await attachAnswerFile(db, token, file, f.id, version, q.id);
    }
    await discard(db, "token=$1 AND form=$2 AND response IS NULL", [token, f.id]);
  });
  return { ok: true };
}
