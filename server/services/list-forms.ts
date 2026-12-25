import type { DashboardData } from '../../shared/api.ts';
import { listOwnedForms } from "../repositories/forms.ts";
import { formUsage, ownerQuota, ownerStorage } from "../repositories/owners.ts";
import type { User } from "../models/entities.ts";
import type { FormKind } from '../../shared/forms.ts';
export async function listForms(user: User, kind: FormKind, task = false): Promise<DashboardData> {
  const [forms, owner, storage, usage] = await Promise.all([listOwnedForms(user.id, kind, task), ownerQuota(user.id), ownerStorage(user.id), formUsage(user.id)]);
  return ({ forms, storage: { quota: Number(owner?.quota ?? 0), used: storage?.used ?? 0 }, usage, user });
}
