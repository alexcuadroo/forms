import { lazy, Suspense } from "react";
import { Toaster } from "sonner";
import { DecisionProvider } from "./components/DecisionDialog";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AccessDenied } from "./features/auth/AccessDenied";

// Quien responde no descarga el panel ni el editor.
const DashboardPage = lazy(() => import("./features/dashboard/Dashboard").then((m) => ({ default: m.DashboardPage })));
const PublicForm = lazy(() => import("./features/runner/PublicForm").then((m) => ({ default: m.PublicForm })));

function Page() {
  const slug = location.pathname.replace(/^\/|\/$/g, "");
  if (slug === "access-denied") return <AccessDenied />;
  return slug ? <PublicForm slug={slug} /> : <DashboardPage />;
}

export function App() {
  return (
    <ErrorBoundary>
      <DecisionProvider>
        <Suspense fallback={<main className="shell"><p role="status">Cargando…</p></main>}>
          <Page />
        </Suspense>
      </DecisionProvider>
      <Toaster position="bottom-right" richColors />
    </ErrorBoundary>
  );
}
