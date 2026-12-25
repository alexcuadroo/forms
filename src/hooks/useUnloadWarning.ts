import { useEffect } from "react";

/** El navegador pide confirmación al recargar o cerrar mientras `active` sea verdadero. */
export function useUnloadWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
