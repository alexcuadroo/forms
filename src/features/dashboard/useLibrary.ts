import { toast } from "sonner";
import { api } from "../../api/client";
import { useDecision } from "../../components/DecisionDialog";
import { useOperation } from "../../hooks/useOperation";
import { useResource } from "../../hooks/useResource";
import { navigate } from "../../lib/navigation";
import type { Tab } from "../../lib/route";
import type { Form } from "../../models/forms";
import type { TaskTemplate } from "../../../shared/tasks.ts";
import { msg } from "../../utils/errors";
import type { Dashboard, Row } from "./types";

function withoutRow(data: Dashboard, id: string): Dashboard {
  const row = data.forms.find((item) => item.id === id);
  if (!row) return data;
  return {
    ...data,
    forms: data.forms.filter((item) => item !== row),
    storage: { ...data.storage, used: Math.max(0, data.storage.used - row.fileBytes) },
    usage: { ...data.usage, forms: Math.max(0, data.usage.forms - 1) },
  };
}

/** Datos de una sección del panel y las acciones sobre sus elementos. */
export function useLibrary(tab: Tab) {
  const ask = useDecision();
  const { busy, run } = useOperation();
  const { data, failed, reload, mutate } = useResource<Dashboard>("/admin/forms?kind=" + tab, { cache: true });
  const worksheet = tab === "worksheet";
  const noun = worksheet ? "ficha" : "formulario";
  const nameOf = (row: Row) => row.title || (worksheet ? "Ficha sin título" : "Formulario sin título");

  const open = (id: string) => navigate({ tab, screen: "edit", id });

  async function remove(row: Row) {
    mutate((value) => withoutRow(value, row.id));
    try {
      await api("/admin/forms/" + row.id, "DELETE", { closed: row.closed });
      // Una recarga en curso pudo traerla de vuelta antes del borrado.
      mutate((value) => withoutRow(value, row.id));
      toast.success(worksheet ? `Ficha «${nameOf(row)}» eliminada.` : `Formulario «${nameOf(row)}» eliminado.`);
    } catch (error) {
      reload();
      toast.error(`No se pudo eliminar «${nameOf(row)}».`, { description: msg(error) });
    }
  }

  return {
    data,
    rows: data?.forms ?? [],
    failed,
    reload,
    busy,
    nameOf,
    open,
    openResults: (id: string) => navigate({ tab, screen: "results", id }),
    create: () => run("create", async () => open((await api<Form>("/admin/forms", "POST")).id)),
    createTask: (template: TaskTemplate) =>
      run("create", async () => open((await api<Form>("/admin/tasks", "POST", template)).id)),
    copyLink: (row: Row) =>
      run("copy", async () => {
        try {
          await navigator.clipboard.writeText(`${location.origin}/${row.slug}`);
        } catch {
          throw new Error("No se pudo copiar el enlace. Revisá los permisos del navegador.");
        }
        toast.success("Enlace copiado.");
      }),
    toggleClosed: (row: Row) =>
      run("state", async () => {
        const { closed } = await api<Form>(`/admin/forms/${row.id}/state`, "POST", { closed: !row.closed });
        mutate((value) => ({
          ...value,
          forms: value.forms.map((item) => (item.id === row.id ? { ...item, closed } : item)),
          usage: { ...value.usage, openForms: Math.max(0, value.usage.openForms + (closed ? -1 : 1)) },
        }));
        toast.success(`${worksheet ? "Ficha" : "Formulario"} ${closed ? "cerrad" : "reabiert"}${worksheet ? "a" : "o"}.`);
      }),
    confirmRemove(row: Row) {
      const answers = worksheet ? "entregas" : "respuestas";
      ask({
        title: row.closed ? `¿Eliminar ${noun} ${worksheet ? "cerrada" : "cerrado"}?` : "¿Eliminar borrador?",
        description: row.closed
          ? `Se eliminarán permanentemente «${nameOf(row)}», sus versiones, sus archivos y todas sus ${answers} (${row.responses}).`
          : `Se eliminarán «${nameOf(row)}» y sus archivos de forma permanente.`,
        acceptLabel: row.closed ? `Eliminar ${noun}` : "Eliminar borrador",
        onAccept: () => void remove(row),
      });
    },
  };
}
export type Library = ReturnType<typeof useLibrary>;
