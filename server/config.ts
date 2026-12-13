function env(name: string, fallback: string) {
  return process.env[name] || fallback;
}

function url(name: string, fallback: string) {
  return env(name, fallback).replace(/\/+$/, "");
}

export const origin = env("PUBLIC_ORIGIN", "http://localhost:5173");

// auth-v2 resuelve la sesión a partir de la cookie compartida. La app nunca
// envía el userId ni guarda credenciales propias.
export const authUrl = url("NEXT_PUBLIC_AUTH_URL", "https://auth.edualex.uy");
export const authInternalUrl = url("AUTH_INTERNAL_URL", authUrl);
export const authApp = env("AUTH_APP_SLUG", "forms");
export const authTimeoutMs = Number(env("AUTH_TIMEOUT_MS", "3000")) || 3000;
export const authServiceToken = () => process.env.AUTH_SERVICE_TOKEN?.trim() || undefined;

// Roles aceptados por la importación interna de fichas de DeCabeza. No
// autorizan el panel: el acceso a la app lo decide la membresía de auth-v2.
export const importRoles = env("FORMS_IMPORT_ROLES", "docente,admin")
  .split(",")
  .map((role) => role.trim())
  .filter(Boolean);

export function loginUrl(redirect = origin + "/") {
  return `${authUrl}/login?redirect=${encodeURIComponent(redirect)}`;
}
