import { tx } from "./connection.ts";
import { lockKey } from "./locks.ts";

/**
 * Migraciones en orden. Una vez desplegada, una entrada no se edita: los
 * cambios de esquema se agregan al final. La primera es idempotente porque
 * también se aplica sobre bases creadas antes de que existiera este registro.
 */
const migrations: string[] = [
  `
CREATE TABLE IF NOT EXISTS owners(id text PRIMARY KEY, quota bigint NOT NULL);
CREATE TABLE IF NOT EXISTS forms(id uuid PRIMARY KEY, owner text NOT NULL REFERENCES owners, slug text UNIQUE, draft jsonb NOT NULL, revision int NOT NULL DEFAULT 0, version int NOT NULL DEFAULT 0, closed boolean NOT NULL DEFAULT false, updated timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS versions(form uuid REFERENCES forms, version int NOT NULL, body jsonb NOT NULL, PRIMARY KEY(form,version));
CREATE TABLE IF NOT EXISTS responses(id uuid PRIMARY KEY, form uuid NOT NULL, version int NOT NULL, answers jsonb NOT NULL, created timestamptz NOT NULL DEFAULT now(), FOREIGN KEY(form,version) REFERENCES versions);
CREATE TABLE IF NOT EXISTS files(id uuid PRIMARY KEY, form uuid NOT NULL REFERENCES forms, bytes int NOT NULL, name text NOT NULL, mime text NOT NULL, kind text NOT NULL, question uuid, version int, token uuid, response uuid REFERENCES responses, expires timestamptz);
CREATE INDEX IF NOT EXISTS forms_owner ON forms(owner);
CREATE INDEX IF NOT EXISTS files_form ON files(form);
CREATE INDEX IF NOT EXISTS responses_form ON responses(form);
CREATE TABLE IF NOT EXISTS trash(id uuid PRIMARY KEY);
ALTER TABLE forms ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'form' CHECK (kind IN ('form', 'worksheet'));
ALTER TABLE responses ADD COLUMN IF NOT EXISTS student_name text;
ALTER TABLE responses ADD COLUMN IF NOT EXISTS focus_losses int NOT NULL DEFAULT 0;
ALTER TABLE responses ADD COLUMN IF NOT EXISTS abandoned boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS worksheet_imports(
  id uuid PRIMARY KEY,
  source text NOT NULL,
  owner text NOT NULL REFERENCES owners,
  worksheet_id uuid NOT NULL,
  snapshot_hash text NOT NULL,
  copy_key text NOT NULL,
  form_id uuid UNIQUE REFERENCES forms ON DELETE SET NULL,
  media jsonb NOT NULL DEFAULT '{}',
  complete boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source, owner, worksheet_id, snapshot_hash, copy_key)
);
ALTER TABLE forms ADD COLUMN IF NOT EXISTS task boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS groups(
  id uuid PRIMARY KEY,
  owner text NOT NULL REFERENCES owners,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner, name)
);
`,
  `
CREATE INDEX IF NOT EXISTS files_response ON files(response);
CREATE INDEX IF NOT EXISTS files_token ON files(token);
CREATE INDEX IF NOT EXISTS files_expires ON files(expires) WHERE expires IS NOT NULL;
`,
];

export async function migrate() {
  await tx(async (db) => {
    // Dos procesos que arrancan a la vez no deben migrar en paralelo.
    await lockKey(db, "forms:migrations");
    await db.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations(version int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    const { rows } = await db.query<{ version: number }>("SELECT version FROM schema_migrations");
    const applied = new Set(rows.map((row) => row.version));
    for (const [index, sql] of migrations.entries()) {
      const version = index + 1;
      if (applied.has(version)) continue;
      await db.query(sql);
      await db.query("INSERT INTO schema_migrations(version) VALUES($1)", [version]);
    }
  });
}
