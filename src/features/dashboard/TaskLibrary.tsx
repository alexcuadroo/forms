import { useState, type FormEvent } from "react";
import { ClipboardList, Plus, Trash2, Users, FolderOpen, X } from "lucide-react";
import { toast } from "sonner";
import { useDecision } from "../../components/DecisionDialog";
import { categories } from "../../../shared/forms.ts";
import { blankTask, maxGroupName, maxTaskItems, taskFormats, taskIssue, type TaskFormat, type TaskTemplate } from "../../../shared/tasks.ts";
import { FormRow } from "./FormRow";
import { filterLibrary, type FilterState } from "./libraryFilters";
import { SearchField } from "./SearchField";
import { StorageMeter } from "./StorageMeter";
import type { Group } from "./types";
import { useGroups } from "./useGroups";
import type { Library } from "./useLibrary";

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter(v => v !== value) : [...list, value];

export function TaskLibrary({ library, filters }: { library: Library; filters: FilterState }) {
  const { data, rows, failed, reload } = library;
  const { search, setSearch, clear, found } = filterLibrary(rows, filters);
  const ask = useDecision();
  const { groups, ...groupActions } = useGroups();
  const [task, setTask] = useState<TaskTemplate>(blankTask);
  const [creating, setCreating] = useState<boolean>();
  // Con tareas creadas, lo primero es la lista; sin ninguna, la plantilla.
  const showTemplate = creating ?? (failed || rows.length === 0 && Boolean(data));
  const [groupName, setGroupName] = useState("");
  const set = (patch: Partial<TaskTemplate>) => setTask(t => ({ ...t, ...patch }));

  function addGroup(e: FormEvent) {
    e.preventDefault();
    if (!groupName.trim()) return;
    void groupActions.add(groupName, group => {
      setTask(t => ({ ...t, groups: [...t.groups, group.name] }));
      setGroupName("");
    });
  }

  function removeGroup(group: Group) {
    ask({
      title: "¿Eliminar grupo?",
      description: `«${group.name}» dejará de aparecer en la plantilla. Las tareas ya creadas no cambian.`,
      acceptLabel: "Eliminar grupo",
      onAccept: () => void groupActions.remove(group, () =>
        setTask(t => ({ ...t, groups: t.groups.filter(name => name !== group.name) }))),
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const issue = taskIssue(task);
    if (issue) return void toast.error(issue, { id: "task-issue" });
    void library.createTask(task);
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
        {rows.length > 0 && (
          <button className={showTemplate ? undefined : "primary"} aria-expanded={showTemplate} onClick={() => setCreating(!showTemplate)}>
            {showTemplate ? <X /> : <Plus />}
            {showTemplate ? "Cerrar plantilla" : "Nueva tarea"}
          </button>
        )}
      </div>
      {showTemplate && (
        <div className="task-layout">
          <form className="card task-template" onSubmit={submit}>
            <h2><ClipboardList size={18} /> Plantilla de tarea</h2>
            <label className="task-field">
              <span>Nombre de la tarea</span>
              <input value={task.title} maxLength={200} placeholder="Ej.: TAREA 1" onChange={e => set({ title: e.target.value })} />
            </label>
            <fieldset className="task-field">
              <legend>Grupos que pueden entregar</legend>
              {!groups?.length && <p className="task-hint">{groups ? "Todavía no tenés grupos. Creá uno en «Mis grupos»." : groupActions.failed ? "No pudimos cargar tus grupos." : "Cargando grupos…"}</p>}
              <div className="task-chips">
                {groups?.map(g => (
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
            <button className="primary" disabled={library.busy}><Plus /> Crear tarea</button>
          </form>
          <aside className="card task-groups">
            <h2><Users size={18} /> Mis grupos</h2>
            <form onSubmit={addGroup} className="task-group-add">
              <input aria-label="Nombre del grupo" placeholder="Ej.: 3°A" maxLength={maxGroupName} value={groupName} onChange={e => setGroupName(e.target.value)} />
              <button disabled={groupActions.busy || !groupName.trim()}>Agregar</button>
            </form>
            {groupActions.failed && <button onClick={groupActions.reload}>Volver a cargar los grupos</button>}
            <ul>
              {groups?.map(g => (
                <li key={g.id}>
                  <span>{g.name}</span>
                  <button type="button" aria-label={`Eliminar grupo ${g.name}`} title="Eliminar grupo" disabled={groupActions.busy} onClick={() => removeGroup(g)}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
      <div className="bar library">
        <div>
          <h2>Tareas creadas</h2>
          <p className="library-count">{data ? `${found.length} de ${rows.length} ${rows.length === 1 ? "tarea" : "tareas"}` : "Tus tareas"}</p>
        </div>
        {rows.length > 0 && <SearchField label="Buscar tarea" value={search} onChange={setSearch} />}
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
      {rows.length > 0 && !found.length && (
        <div className="empty">
          <h2>Sin coincidencias</h2>
          <button onClick={clear}>Limpiar búsqueda</button>
        </div>
      )}
      <div className="form-list">
        {found.map(r => <FormRow key={r.id} row={r} library={library} />)}
      </div>
      {data && <StorageMeter storage={data.storage} className="storage" />}
    </>
  );
}
