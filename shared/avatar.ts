// Avatares permitidos: los del auth central y los de Google. Cualquier otra
// URL se descarta y se muestra la inicial.
export const productionAuth = "https://auth.edualex.uy";
const googleHost = /^lh\d\.googleusercontent\.com$/;

export function avatarUrl(value: unknown, authUrl: string): string | undefined {
  if (typeof value !== "string" || value.length > 2000) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  const authOrigins = new Set([productionAuth, new URL(authUrl).origin]);
  if (authOrigins.has(url.origin) && url.pathname.startsWith("/api/avatars/")) return url.href;
  if (url.protocol === "https:" && googleHost.test(url.hostname)) return url.href;
  return undefined;
}

/** Directiva img-src: imágenes propias, data/blob y los orígenes de avatar. */
export function imageSources(authUrl: string) {
  const auth = new Set([productionAuth, new URL(authUrl).origin]);
  return ["'self'", "data:", "blob:", ...auth, "https://*.googleusercontent.com"].join(" ");
}
