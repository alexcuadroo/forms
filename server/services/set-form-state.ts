import { tx } from "../database/connection.ts";
import { setClosed } from "../repositories/form-writes.ts";
import { fail } from "../errors.ts";
import type { User } from "../models/entities.ts";
import { owned } from "../repositories/forms.ts";
import { lockPlan, requireOpenSlot } from "./plan-limits.ts";
export async function setFormState(id: string, user: User, input: { closed?: unknown } | undefined) {
  const closed = input?.closed;
  if (typeof closed !== "boolean") fail(400, "Estado inválido.");
  return tx(async (db) => {
    if (!closed) await lockPlan(db, user);
    const f = await owned(id, user.id, db, true);
    if (!f.version) fail(400, "Publicá el formulario primero.");
    if (f.closed && !closed) await requireOpenSlot(db, user);
    return setClosed(db, f.id, closed);
  });
}
