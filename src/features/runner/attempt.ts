import type { RunnerState } from "./runnerState";

/**
 * Avance sin enviar. Vive en `sessionStorage`: resiste una recarga o que el
 * celular descarte la pestaña, pero no queda en el equipo al cerrarla.
 */
export type Attempt = { token: string; losses: number; state: RunnerState };

const keyOf = (slug: string, version: number) => `forms:avance:${slug}:${version}`;

export function readAttempt(slug: string, version: number): Attempt | undefined {
  try {
    const attempt = JSON.parse(sessionStorage.getItem(keyOf(slug, version)) ?? "null") as Attempt | null;
    return attempt?.token && attempt.state?.answers ? attempt : undefined;
  } catch {
    return undefined;
  }
}

export function saveAttempt(slug: string, version: number, attempt: Attempt) {
  try {
    sessionStorage.setItem(keyOf(slug, version), JSON.stringify(attempt));
  } catch {
    // Sin almacenamiento disponible el recorrido sigue igual, sin recuperación.
  }
}

export function clearAttempt(slug: string, version: number) {
  try {
    sessionStorage.removeItem(keyOf(slug, version));
  } catch {
    // Ídem.
  }
}
