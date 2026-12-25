import { pool, first } from "../database/connection.ts";
import type { Database } from "../database/connection.ts";
import type { ResultFile, ResultRow, ResultVersion } from "../../shared/api.ts";
import type { Answers } from "../../shared/forms.ts";
export async function resultsFor(form: string) {
  const [versions, rows, files] = await Promise.all([
    pool.query<ResultVersion>("SELECT version,body FROM versions WHERE form=$1 ORDER BY version DESC", [form]),
    pool.query<ResultRow>("SELECT * FROM responses WHERE form=$1 ORDER BY created DESC", [form]),
    pool.query<ResultFile>("SELECT id,name,mime,bytes FROM files WHERE form=$1 AND response IS NOT NULL", [form]),
  ]);
  return { versions: versions.rows, rows: rows.rows, files: files.rows };
}

export function deleteResponse(db: Database, form: string, response: string) {
  return db.query("DELETE FROM responses WHERE form=$1 AND id=$2", [form, response]);
}

export function previousSubmission(db: Database, token: string) {
  return first<{ slug: string }>(db, "SELECT f.slug FROM responses r JOIN forms f ON f.id=r.form WHERE r.id=$1", [token]);
}

export function insertResponse(
  db: Database,
  token: string,
  form: string,
  version: number,
  answers: Answers,
  studentName?: string,
  focusLosses = 0,
  abandoned = false,
) {
  return db.query(
    "INSERT INTO responses(id,form,version,answers,student_name,focus_losses,abandoned) VALUES($1,$2,$3,$4,$5,$6,$7)",
    [token, form, version, answers, studentName ?? null, focusLosses, abandoned],
  );
}

export function attachAnswerFile(db: Database, token: string, file: string, form: string, version: number, question: string) {
  return db.query("UPDATE files SET response=$1,expires=NULL WHERE token=$1 AND id=$2 AND form=$3 AND version=$4 AND question=$5 AND response IS NULL AND expires>now()", [token, file, form, version, question]);
}
