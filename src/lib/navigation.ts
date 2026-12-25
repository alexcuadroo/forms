import { useEffect, useEffectEvent, useMemo, useSyncExternalStore } from "react";
import { parseRoute, routeUrl, type Route } from "./route";

/** Recibe una función que retoma la navegación detenida. */
type Blocker = (proceed: () => void) => void;

const listeners = new Set<() => void>();
let blocker: Blocker | undefined;
// Posición en el historial propio: permite deshacer un «atrás» bloqueado.
let position = readPosition();
let ignoreNext = false;

function readPosition(): number {
  return typeof history.state?.position === "number" ? history.state.position : 0;
}

function notify() {
  for (const listener of listeners) listener();
}

function onPopState() {
  const next = readPosition();
  if (ignoreNext) {
    ignoreNext = false;
    return;
  }
  const delta = next - position;
  if (blocker && delta) {
    ignoreNext = true;
    history.go(-delta);
    blocker(() => {
      blocker = undefined;
      history.go(delta);
    });
    return;
  }
  position = next;
  notify();
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("popstate", onPopState);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("popstate", onPopState);
  };
}

export function navigate(route: Route, { replace = false } = {}) {
  if (!replace) position += 1;
  history[replace ? "replaceState" : "pushState"]({ position }, "", routeUrl(route));
  notify();
}

export function useRoute() {
  const search = useSyncExternalStore(subscribe, () => location.search);
  return useMemo(() => parseRoute(search), [search]);
}

/** Pide confirmación antes de que el navegador vuelva atrás o avance. */
export function useNavigationBlocker(active: boolean, onBlocked: Blocker) {
  const blocked = useEffectEvent(onBlocked);
  useEffect(() => {
    if (!active) return;
    const current: Blocker = (proceed) => blocked(proceed);
    blocker = current;
    return () => {
      if (blocker === current) blocker = undefined;
    };
  }, [active]);
}
