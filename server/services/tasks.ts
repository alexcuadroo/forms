import { randomUUID } from "node:crypto";
import { pool } from "../database/connection.ts";
import { groupsOf, insertGroup, removeGroup } from "../repositories/groups.ts";
import { insertForm } from "../repositories/form-writes.ts";
import { fail } from "../errors.ts";
import type { User } from "../models/entities.ts";
import { uuid } from "../../shared/forms.ts";
import { maxGroupName, taskDraft, taskIssue, type TaskTemplate } from "../../shared/tasks.ts";

export function listGroups(user: User) {
  return groupsOf(user.id);
}

export async function createGroup(user: User, body: unknown) {
  const raw = (body as { name?: unknown } | undefined)?.name;
  const name = typeof raw === "string" ? raw.trim() : "";
  if (!name || name.length > maxGroupName) fail(400, `El nombre del grupo debe tener entre 1 y ${maxGroupName} caracteres.`);
  const group = await insertGroup(randomUUID(), user.id, name);
  if (!group) fail(409, "Ya tenés un grupo con ese nombre.");
  return group;
}

export async function deleteGroup(user: User, id: string) {
  if (!uuid(id)) fail(404, "Grupo no encontrado.");
  if (!(await removeGroup(id, user.id))) fail(404, "Grupo no encontrado.");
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
