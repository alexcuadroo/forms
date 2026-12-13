const FALLBACK_AUTH_URL = "https://auth.edualex.uy";

export const authUrl = (
  import.meta.env.NEXT_PUBLIC_AUTH_URL?.trim() || FALLBACK_AUTH_URL
).replace(/\/+$/, "");

/** Login central de auth-v2: la app no tiene formulario propio. */
export function loginUrl(redirect = location.href) {
  return `${authUrl}/login?redirect=${encodeURIComponent(redirect)}`;
}

export function goToLogin(redirect = location.href) {
  location.assign(loginUrl(redirect));
}

/** Borra la sesión compartida a través de la API y vuelve al login central. */
export async function logout() {
  const response = await fetch("/api/logout", { method: "POST" });
  if (!response.ok) throw new Error("No se pudo cerrar la sesión.");
  goToLogin(location.origin + "/");
}
