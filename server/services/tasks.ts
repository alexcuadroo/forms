import { randomUUID } from "node:crypto";
import { pool } from "../database/connection.ts";
import { insertForm } from "../repositories/form-writes.ts";
import { fail } from "../errors.ts";
import type { User } from "../models/entities.ts";
import { uuid } from "../../shared/forms.ts";
import { maxGroupName, taskDraft, taskIssue, type TaskTemplate } from "../../shared/tasks.ts";

export type Group = { id: string; name: string };

export async function listGroups(user: User) {
  return (await pool.query<Group>("SELECT id, name FROM groups WHERE owner=$1 ORDER BY name", [user.id])).rows;
}

export async function createGroup(user: User, body: unknown) {
  const raw = (body as { name?: unknown } | undefined)?.name;
  const name = typeof raw === "string" ? raw.trim() : "";
  if (!name || name.length > maxGroupName) fail(400, `El nombre del grupo debe tener entre 1 y ${maxGroupName} caracteres.`);
  const { rows } = await pool.query<Group>(
    "INSERT INTO groups(id, owner, name) VALUES($1,$2,$3) ON CONFLICT(owner, name) DO NOTHING RETURNING id, name",
    [randomUUID(), user.id, name],
  );
  if (!rows[0]) fail(409, "Ya tenés un grupo con ese nombre.");
  return rows[0];
}

export async function deleteGroup(user: User, id: string) {
  if (!uuid(id)) fail(404, "Grupo no encontrado.");
  const { rowCount } = await pool.query("DELETE FROM groups WHERE id=$1 AND owner=$2", [id, user.id]);
  if (!rowCount) fail(404, "Grupo no encontrado.");
  return { ok: true };
}

/** Crea un formulario de tarea a partir de la plantilla, con grupos del docente. */
export async function createTask(user: User, body: unknown) {
  const issue = taskIssue(body);
  if (issue) fail(400, issue);
  const template = body as TaskTemplate;
  const owned = new Set((await listGroups(user)).map(group => group.name));
  if (template.groups.some(group => !owned.has(group))) fail(400, "Elegí grupos de tu lista.");
  return insertForm(randomUUID(), user.id, taskDraft(template), "form", pool, true);
}
