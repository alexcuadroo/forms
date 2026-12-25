import { lazy, Suspense, useState } from "react";
import { BookOpen, ClipboardList, FileText } from "lucide-react";
import { useResource } from "../../hooks/useResource";
import { navigate, useRoute } from "../../lib/navigation";
import type { Tab } from "../../lib/route";
import type { Form } from "../../models/forms";
import { DashboardHeader } from "./DashboardHeader";
import { FormLibrary } from "./FormLibrary";
import { TaskLibrary } from "./TaskLibrary";
import { WorksheetLibrary } from "./WorksheetLibrary";
import { noFilters, type Filters, type FilterState } from "./libraryFilters";
import { useLibrary } from "./useLibrary";

const Editor = lazy(() => import("../editor/Editor").then((m) => ({ default: m.Editor })));
const Results = lazy(() => import("../results/Results").then((m) => ({ default: m.Results })));

const sections = [
  { tab: "form", label: "Formularios", Icon: FileText },
  { tab: "task", label: "Tareas", Icon: ClipboardList },
  { tab: "worksheet", label: "Fichas digitales", Icon: BookOpen },
] as const;

export function DashboardPage() {
  const route = useRoute();
  const { tab } = route;
  const [filters, setFilters] = useState<Partial<Record<Tab, Filters>>>({});
  // Reemplaza la entrada: «atrás» no debe reabrir lo que se acaba de cerrar.
  const back = () => navigate({ tab, screen: "list" }, { replace: true });

  if (route.screen !== "list")
    return (
      <Suspense fallback={<main className="shell"><p role="status">Abriendo…</p></main>}>
        {route.screen === "edit"
          ? <EditorScreen key={route.id} id={route.id} back={back} />
          : <Results key={route.id} id={route.id} back={back} />}
      </Suspense>
    );
  return (
    <LibraryScreen
      tab={tab}
      filters={[filters[tab] ?? noFilters, (value) => setFilters({ ...filters, [tab]: value })]}
    />
  );
}

function LibraryScreen({ tab, filters }: { tab: Tab; filters: FilterState }) {
  const library = useLibrary(tab);
  // El encabezado conserva la cuenta mientras se carga otra sección.
  const [user, setUser] = useState(library.data?.user);
  if (library.data && library.data.user !== user) setUser(library.data.user);
  return (
    <>
      <DashboardHeader user={user} />
      <main className={"shell dashboard" + (tab === "worksheet" ? " worksheets-view" : "")}>
        <nav aria-label="Secciones del panel" className="dashboard-sections">
          {sections.map(({ tab: value, label, Icon }) => (
            <button
              key={value}
              type="button"
              className={value === tab ? "active" : ""}
              aria-pressed={value === tab}
              onClick={() => value !== tab && navigate({ tab: value, screen: "list" })}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </nav>
        {tab === "task"
          ? <TaskLibrary library={library} filters={filters} />
          : tab === "worksheet"
            ? <WorksheetLibrary library={library} filters={filters} />
            : <FormLibrary library={library} filters={filters} />}
      </main>
    </>
  );
}

function EditorScreen({ id, back }: { id: string; back: () => void }) {
  const { data, failed } = useResource<Form>("/admin/forms/" + id, { silentStatus: 404 });
  if (data) return <Editor form={data} back={back} />;
  return (
    <main className="shell">
      <p role={failed ? "alert" : "status"}>
        {failed
          ? "No se pudo abrir este elemento. Puede que se haya eliminado o pertenezca a otra cuenta."
          : "Abriendo…"}
      </p>
      <button onClick={back}>Volver al panel</button>
    </main>
  );
}
