import { api } from "../../api/client";
import { useOperation } from "../../hooks/useOperation";
import { useResource } from "../../hooks/useResource";
import type { Group } from "./types";

export function useGroups() {
  const { data, failed, reload, mutate } = useResource<Group[]>("/admin/groups", { cache: true });
  const { busy, run } = useOperation();
  return {
    groups: data,
    failed,
    reload,
    busy,
    add: (name: string, onAdded: (group: Group) => void) =>
      run("add", async () => {
        const group = await api<Group>("/admin/groups", "POST", { name });
        mutate((list) => [...list, group].sort((a, b) => a.name.localeCompare(b.name, "es")));
        onAdded(group);
      }),
    remove: (group: Group, onRemoved: () => void) =>
      run("remove", async () => {
        await api("/admin/groups/" + group.id, "DELETE");
        mutate((list) => list.filter((item) => item.id !== group.id));
        onRemoved();
      }),
  };
}
