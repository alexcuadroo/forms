import { useState, type FormEvent } from "react";
import { ClipboardList, Plus, Trash2, Users, FolderOpen } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../api/client";
import { msg } from "../../utils/errors";
import { useResource } from "../../hooks/useResource";
import { categories } from "../../../shared/forms.ts";
import { blankTask, maxGroupName, maxTaskItems, taskFormats, taskIssue, type TaskFormat, type TaskTemplate } from "../../../shared/tasks.ts";
import { FormRow } from "./FormRow";
import type { Dashboard, Row } from "./types";
import type { useDashboard } from "./useDashboard";

type Group = { id: string; name: string };
type Props = {
  data?: Dashboard;
  rows: Row[];
  failed: boolean;
  reload: () => void;
  actions: ReturnType<typeof useDashboard>;
};

export function TaskLibrary({ data, rows, failed, reload, actions }: Props) {
  const groups = useResource<Group[]>("/admin/groups");
  const [task, setTask] = useState<TaskTemplate>(blankTask);
  const [groupName, setGroupName] = useState("");
  const [savingGroup, setSavingGroup] = useState(false);
  const set = (patch: Partial<TaskTemplate>) => setTask(t => ({ ...t, ...patch }));
  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter(v => v !== value) : [...list, value];

  async function addGroup(e: FormEvent) {
    e.preventDefault();
    if (!groupName.trim() || savingGroup) return;
    setSavingGroup(true);
    try {
      const group = await api<Group>("/admin/groups", "POST", { name: groupName });
      set({ groups: [...task.groups, group.name] });
      setGroupName("");
      groups.reload();
    } catch (error) {
      toast.error(msg(error));
    } finally {
      setSavingGroup(false);
    }
  }

  async function removeGroup(group: Group) {
    try {
      await api("/admin/groups/" + group.id, "DELETE");
      set({ groups: task.groups.filter(g => g !== group.name) });
      groups.reload();
    } catch (error) {
      toast.error(msg(error));
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const issue = taskIssue(task);
    if (issue) return void toast.error(issue);
    void actions.createTask(task);
  }

  const count = (key: "links" | "files", label: string) => (
    <label className="task-field">
      <span>{label}</span>
      <select value={task[key]} onChange={e => set({ [key]: Number(e.target.value) })}>
        {Array.from({ length: maxTaskItems }, (_, i) => i + 1).map(n => (
          <option key={n} value={n}>{n === 1 ? "Uno" : `Hasta ${n}`}</option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <div className="bar heading">
        <div>
          <h1>Tareas</h1>
          <p>Completá la plantilla con tus datos y grupos; se crea un formulario listo para revisar y publicar.</p>
        </div>
      </div>
      <div className="task-layout">
        <form className="card task-template" onSubmit={submit}>
          <h2><ClipboardList size={18} /> Plantilla de tarea</h2>
          <label className="task-field">
            <span>Nombre de la tarea</span>
            <input value={task.title} maxLength={200} placeholder="Ej.: TAREA 1" onChange={e => set({ title: e.target.value })} />
          </label>
          <fieldset className="task-field">
            <legend>Grupos que pueden entregar</legend>
            {!groups.data?.length && <p className="task-hint">{groups.data ? "Todavía no tenés grupos. Creá uno en la lista de la derecha." : "Cargando grupos…"}</p>}
            <div className="task-chips">
              {groups.data?.map(g => (
                <label key={g.id} className={task.groups.includes(g.name) ? "active" : ""}>
                  <input type="checkbox" checked={task.groups.includes(g.name)} onChange={() => set({ groups: toggle(task.groups, g.name) })} />
                  {g.name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="task-field">
            <legend>Formato de entrega</legend>
            <div className="task-chips">
              {(Object.keys(taskFormats) as TaskFormat[]).map(f => (
                <label key={f} className={task.format === f ? "active" : ""}>
                  <input type="radio" name="task-format" checked={task.format === f} onChange={() => set({ format: f })} />
                  {taskFormats[f]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="task-row">
            {task.format !== "file" && count("links", "Enlaces")}
            {task.format !== "link" && count("files", "Archivos")}
          </div>
          {task.format !== "link" && (
            <fieldset className="task-field">
              <legend>Archivos permitidos</legend>
              <div className="task-chips">
                {categories.map(c => (
                  <label key={c} className={task.categories.includes(c) ? "active" : ""}>
                    <input type="checkbox" checked={task.categories.includes(c)} onChange={() => set({ categories: toggle(task.categories, c) })} />
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <p className="task-hint">El formulario incluye Nombre y Grupo. Si hay varios enlaces o archivos, solo el primero es obligatorio.</p>
          <button className="primary" disabled={actions.busy}><Plus /> Crear tarea</button>
        </form>
        <aside className="card task-groups">
          <h2><Users size={18} /> Mis grupos</h2>
          <form onSubmit={addGroup} className="task-group-add">
            <input aria-label="Nombre del grupo" placeholder="Ej.: 3°A" maxLength={maxGroupName} value={groupName} onChange={e => setGroupName(e.target.value)} />
            <button disabled={savingGroup || !groupName.trim()}>Agregar</button>
          </form>
          {groups.failed && <button onClick={groups.reload}>Volver a cargar los grupos</button>}
          <ul>
            {groups.data?.map(g => (
              <li key={g.id}>
                <span>{g.name}</span>
                <button type="button" aria-label={`Eliminar grupo ${g.name}`} title="Eliminar grupo" onClick={() => void removeGroup(g)}><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <div className="bar library">
        <div>
          <h2>Tareas creadas</h2>
          <p className="library-count">{data ? `${rows.length} tareas` : "Tus tareas"}</p>
        </div>
      </div>
      {failed && <button onClick={reload}>Volver a cargar las tareas</button>}
      {!data && !failed && <p role="status">Cargando tareas…</p>}
      {data && !rows.length && (
        <div className="empty">
          <FolderOpen size={38} />
          <h2>Todavía no creaste tareas</h2>
          <p>Usá la plantilla para crear la primera.</p>
        </div>
      )}
      <div className="form-list">
        {rows.map(r => <FormRow key={r.id} r={r} actions={actions} />)}
      </div>
    </>
  );
}
