import type { Pool, PoolClient, QueryResultRow } from "pg";
import pg from "pg";
export type Database = Pool | PoolClient;
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
// Sin este listener, el corte de una conexión inactiva termina el proceso.
// El pool ya descarta ese cliente y abre otro en la próxima consulta.
pool.on("error", (error) => {
  console.error("[postgres] se perdió una conexión inactiva", error.message);
});
export async function tx<T>(fn: (db: PoolClient) => Promise<T>) {
  const db = await pool.connect();
  let broken: Error | undefined;
  try {
    await db.query("BEGIN");
    const out = await fn(db);
    await db.query("COMMIT");
    return out;
  } catch (e) {
    // Un ROLLBACK fallido no debe ocultar el error original, pero ese cliente
    // no puede volver al pool con una transacción abierta.
    await db.query("ROLLBACK").catch((error: Error) => {
      broken = error;
    });
    throw e;
  } finally {
    db.release(broken);
  }
}
export async function first<T extends QueryResultRow = QueryResultRow>(
  db: Database,
  sql: string,
  args: unknown[] = [],
): Promise<T | undefined> {
  return (await db.query<T>(sql, args)).rows[0];
}
