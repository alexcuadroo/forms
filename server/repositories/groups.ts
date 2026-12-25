import { first, pool } from "../database/connection.ts";
import type { Group } from "../../shared/api.ts";

export async function groupsOf(owner: string) {
  return (await pool.query<Group>("SELECT id, name FROM groups WHERE owner=$1 ORDER BY name", [owner])).rows;
}

/** Devuelve undefined si el docente ya tiene un grupo con ese nombre. */
export function insertGroup(id: string, owner: string, name: string) {
  return first<Group>(
    pool,
    "INSERT INTO groups(id, owner, name) VALUES($1,$2,$3) ON CONFLICT(owner, name) DO NOTHING RETURNING id, name",
    [id, owner, name],
  );
}

export async function removeGroup(id: string, owner: string) {
  const { rowCount } = await pool.query("DELETE FROM groups WHERE id=$1 AND owner=$2", [id, owner]);
  return Boolean(rowCount);
}
