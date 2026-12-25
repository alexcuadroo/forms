import { toast } from "sonner";
import { ApiError } from "../api/client";

export const msg = (e: unknown) =>
  e instanceof Error ? e.message : "Falló la operación.";

/** Si la sesión venció, ofrece renovarla en otra pestaña para no perder el trabajo. */
export function notifyError(error: unknown) {
  const login = error instanceof ApiError ? error.login : undefined;
  toast.error(msg(error), login
    ? {
        duration: Infinity,
        id: "session-expired",
        action: { label: "Iniciar sesión", onClick: () => window.open(login, "_blank", "noopener") },
      }
    : undefined);
}
