import { loginReturningTo } from "../lib/route";

export class ApiError extends Error {
  status: number;
  /** Presente cuando hay que renovar la sesión sin abandonar la pantalla. */
  login?: string;
  constructor(message: string, status: number, login?: string) {
    super(message);
    this.status = status;
    this.login = login;
  }
}

type Failure = { error?: string; login?: string; denied?: boolean; reason?: string | null };

function redirectDenied(reason?: string | null) {
  const params = new URLSearchParams();
  if (reason) params.set("reason", reason);
  location.assign("/access-denied" + (params.size ? `?${params}` : ""));
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api" + url, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError("No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.", 0);
  }
  // Un proxy puede responder HTML: no mostrar el error del parser.
  const data: unknown = await response.json().catch(() => undefined);
  if (response.ok && data !== undefined) return data as T;
  if (init.signal?.aborted) throw new DOMException("Petición cancelada.", "AbortError");
  const { error, login, denied, reason } = (data ?? {}) as Failure;
  const reading = init.method === "GET";
  if (login && !reading)
    // Redirigir desde una escritura descartaría lo que se intentaba guardar.
    throw new ApiError(
      "Tu sesión venció. Iniciá sesión en otra pestaña, volvé acá e intentá de nuevo.",
      response.status,
      login,
    );
  if (login) location.assign(loginReturningTo(login, location.href));
  else if (denied && reading) redirectDenied(reason);
  throw new ApiError(
    error || "El servicio no está disponible en este momento. Intentá de nuevo en unos minutos.",
    response.status,
  );
}

export function api<T = unknown>(
  url: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
) {
  return request<T>(url, {
    method,
    signal,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const maxUploadBytes = 10_000_000;

export async function upload(url: string, file: File) {
  if (file.size > maxUploadBytes) throw new Error("El archivo supera los 10 MB.");
  const { id } = await request<{ id: string }>(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    },
    body: file,
  });
  return id;
}
