import test from "node:test";
import assert from "node:assert/strict";
import { pool, tx } from "../server/database/connection.ts";
import { migrate } from "../server/database/migrate.ts";
import { published } from "../server/repositories/forms.ts";

test("el corte de una conexión inactiva no termina el proceso", (t) => {
  t.mock.method(console, "error", () => {});
  assert.doesNotThrow(() => pool.emit("error", new Error("conexión cortada"), {} as never));
});

test("si falla el ROLLBACK informa el error original y descarta el cliente", async (t) => {
  const released: unknown[] = [];
  const lost = new Error("sin conexión");
  t.mock.method(pool, "connect", async () => ({
    query: async (sql: string) => { if (sql === "ROLLBACK") throw lost; },
    release: (error: unknown) => released.push(error),
  }));
  await assert.rejects(tx(async () => { throw new Error("original"); }), /original/);
  assert.deepEqual(released, [lost]);
});

test("cada migración se aplica una sola vez", async (t) => {
  const applied: number[] = [];
  let schemaChanges = 0;
  t.mock.method(pool, "connect", async () => ({
    release() {},
    query: async (sql: string, args: number[] = []) => {
      if (sql.startsWith("SELECT version")) return { rows: applied.map((version) => ({ version })) };
      if (sql.startsWith("INSERT INTO schema_migrations")) applied.push(args[0]);
      if (sql.startsWith("\n")) schemaChanges++;
      return { rows: [] };
    },
  }));
  await migrate();
  await migrate();
  assert.deepEqual(applied, [1, 2]);
  assert.equal(schemaChanges, 2);
});

test("una versión no numérica responde 404 sin consultar la base", async (t) => {
  const query = t.mock.method(pool, "query", async () => ({ rows: [] }));
  await assert.rejects(published("abcd", pool, "abc"), { status: 404 });
  assert.equal(query.mock.callCount(), 0);
});
