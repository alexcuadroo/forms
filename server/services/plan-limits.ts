import type { Database } from "../database/connection.ts";
import { lockKey } from "../database/locks.ts";
import { fail } from "../errors.ts";
import type { User } from "../models/entities.ts";
import { formUsage } from "../repositories/owners.ts";
import { planOf } from "../../shared/plans.ts";

type Account = Pick<User, "id" | "plan">;

/**
 * Serializa los cambios que consumen cupo: dos pedidos simultáneos no pueden
 * superar el límite. Se toma antes que cualquier bloqueo de filas, para que dos
 * transacciones no se esperen entre sí.
 */
export function lockPlan(db: Database, user: Account) {
  return lockKey(db, `plan:${user.id}`);
}

/** Requiere `lockPlan` en la misma transacción. */
export async function requireFormSlot(db: Database, user: Account) {
  const { name, limits } = planOf(user.plan);
  if (limits.forms !== null && (await formUsage(user.id, db)).forms >= limits.forms)
    fail(409, `Tu plan ${name} permite hasta ${limits.forms} formularios, tareas y fichas en total. Eliminá alguno o mejorá tu plan.`);
}

/** Requiere `lockPlan` en la misma transacción. */
export async function requireOpenSlot(db: Database, user: Account) {
  const { name, limits } = planOf(user.plan);
  if (limits.openForms !== null && (await formUsage(user.id, db)).openForms >= limits.openForms)
    fail(409, `Tu plan ${name} permite hasta ${limits.openForms} formularios, tareas y fichas abiertos a la vez. Cerrá alguno o mejorá tu plan.`);
}

export function requireGroupSlot(user: Account, used: number) {
  const { name, limits } = planOf(user.plan);
  if (limits.groups !== null && used >= limits.groups)
    fail(409, `Tu plan ${name} permite hasta ${limits.groups} grupos. Eliminá alguno o mejorá tu plan.`);
}
