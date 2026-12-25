import { first } from "../database/connection.ts";
import type { Database } from "../database/connection.ts";

export type ImportMedia = Record<string, { id: string; bytes: number }>;
export type ImportRow = {
  id: string;
  owner: string;
  form_id: string | null;
  complete: boolean;
  media: ImportMedia;
};
/** Origen, cuenta, ficha, huella del contenido y copia. */
export type ImportIdentity = [source: string, owner: string, worksheet: string, snapshot: string, copy: string];

export function findImport(db: Database, identity: ImportIdentity) {
  return first<ImportRow>(db, "SELECT * FROM worksheet_imports WHERE source=$1 AND owner=$2 AND worksheet_id=$3 AND snapshot_hash=$4 AND copy_key=$5", identity);
}

export function insertImport(
  db: Database,
  { id, identity, formId, media, complete }: { id: string; identity: ImportIdentity; formId: string; media: ImportMedia; complete: boolean },
) {
  return db.query(
    "INSERT INTO worksheet_imports(id,source,owner,worksheet_id,snapshot_hash,copy_key,form_id,media,complete) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    [id, ...identity, formId, media, complete],
  );
}

export function lockImport(db: Database, id: string) {
  return first<ImportRow>(db, "SELECT * FROM worksheet_imports WHERE id=$1 FOR UPDATE", [id]);
}

export function importedMedia(db: Database, id: string, form: string) {
  return first(db, "SELECT id FROM files WHERE id=$1 AND form=$2 AND kind='media'", [id, form]);
}

export function completeImport(db: Database, id: string) {
  return db.query("UPDATE worksheet_imports SET complete=true WHERE id=$1", [id]);
}

export async function staleImports(db: Database) {
  return (await db.query<ImportRow>("SELECT * FROM worksheet_imports WHERE NOT complete AND created_at < now() - interval '24 hours' ORDER BY created_at LIMIT 25 FOR UPDATE SKIP LOCKED")).rows;
}

export async function removeImport(db: Database, row: ImportRow) {
  await db.query("DELETE FROM worksheet_imports WHERE id=$1", [row.id]);
  if (row.form_id) await db.query("DELETE FROM forms WHERE id=$1 AND version=0", [row.form_id]);
}
