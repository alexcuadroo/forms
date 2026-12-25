import { uuid } from "../../shared/forms.ts";

export type Tab = "form" | "task" | "worksheet";
export type Route = { tab: Tab; screen: "list" } | { tab: Tab; screen: "edit" | "results"; id: string };

const tabParam: Record<Tab, string | undefined> = { form: undefined, task: "tasks", worksheet: "worksheets" };

/** `?tab=` elige la sección; `?form=` abre el editor y `?results=` los resultados. */
export function parseRoute(search: string): Route {
  const params = new URLSearchParams(search);
  const name = params.get("tab");
  const tab: Tab = name === "worksheets" ? "worksheet" : name === "tasks" ? "task" : "form";
  const results = params.get("results");
  if (uuid(results)) return { tab, screen: "results", id: results };
  const form = params.get("form");
  if (uuid(form)) return { tab, screen: "edit", id: form };
  return { tab, screen: "list" };
}

export function routeUrl(route: Route) {
  const params = new URLSearchParams();
  const tab = tabParam[route.tab];
  if (tab) params.set("tab", tab);
  if (route.screen !== "list") params.set(route.screen === "edit" ? "form" : "results", route.id);
  return "/" + (params.size ? `?${params}` : "");
}

/**
 * La API arma el login con la raíz del panel como destino. Esto lo reemplaza
 * por la pantalla actual, reconstruida desde la ruta para no arrastrar otros
 * parámetros de la URL.
 */
export function loginReturningTo(login: string, here: string) {
  const current = new URL(here);
  if (current.pathname !== "/") return login;
  const url = new URL(login);
  const target = url.searchParams.get("redirect") ?? current.origin;
  url.searchParams.set("redirect", new URL(routeUrl(parseRoute(current.search)), target).href);
  return url.href;
}
