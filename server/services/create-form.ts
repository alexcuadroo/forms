import { tx } from "../database/connection.ts";
import { insertForm } from "../repositories/form-writes.ts";
import type { User } from "../models/entities.ts";
import { blank } from "../../shared/forms.ts";
import { lockPlan, requireFormSlot } from "./plan-limits.ts";
import { randomUUID } from "node:crypto";
export async function createForm(user: User) {
  return tx(async (db) => {
    await lockPlan(db, user);
    await requireFormSlot(db, user);
    return insertForm(randomUUID(), user.id, blank(), "form", db);
  });
}
