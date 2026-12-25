import { first, pool } from "../database/connection.ts";
import type { Database } from "../database/connection.ts";
import type { User } from "../models/entities.ts";
import type { PlanUsage } from "../../shared/api.ts";
import { planOf } from "../../shared/plans.ts";
export async function syncOwner(user: Pick<User, 'id' | 'plan'>, db: Database = pool) {
  await db.query(
    "INSERT INTO owners VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET quota=excluded.quota WHERE owners.quota<>excluded.quota",
    [user.id, planOf(user.plan).limits.storage],
  );
}

/** Cuenta todas las secciones juntas: formularios, tareas y fichas. */
export async function formUsage(owner: string, db: Database = pool): Promise<PlanUsage> {
  const usage = await first<PlanUsage>(
    db,
    `SELECT count(*)::int AS forms, (count(*) FILTER (WHERE version>0 AND NOT closed))::int AS "openForms" FROM forms WHERE owner=$1`,
    [owner],
  );
  return usage ?? { forms: 0, openForms: 0 };
}

export function ownerQuota(owner: string) {
  return first<{ quota: string }>(pool, "SELECT quota FROM owners WHERE id=$1", [owner]);
}

export function ownerStorage(owner: string) {
  return first<{ used: number }>(pool, "SELECT COALESCE(sum(files.bytes), 0)::float8 AS used FROM files JOIN forms ON forms.id=files.form WHERE forms.owner=$1", [owner]);
}
