import { uuid } from '../../shared/forms.ts';

function returnToWorksheet(login: string) {
  const here = new URL(location.href);
  if (here.pathname !== '/' || here.searchParams.get('tab') !== 'worksheets') return login;
  const url = new URL(login);
  const target = new URL(url.searchParams.get('redirect') ?? here.origin);
  target.search = '';
  target.searchParams.set('tab', 'worksheets');
  const form = here.searchParams.get('form');
  if (uuid(form)) target.searchParams.set('form', form);
  url.searchParams.set('redirect', target.href);
  return url.href;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
function redirectForAuth(data: {
  login?: string;
  denied?: boolean;
  reason?: string | null;
}) {
  if (data.login) {
    location.assign(returnToWorksheet(data.login));
    return true;
  }
  if (data.denied) {
    const params = new URLSearchParams();
    if (data.reason) params.set("reason", data.reason);
    location.assign("/access-denied" + (params.size ? `?${params}` : ""));
    return true;
  }
  return false;
}
export async function api<T = unknown>(
  url: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const r = await fetch("/api" + url, {
    method,
    signal,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) {
    redirectForAuth(data);
    throw new ApiError(data.error || "Falló la conexión.", r.status);
  }
  return data;
}
export async function upload(url: string, file: File) {
  if (file.size > 10000000) throw Error("El archivo supera los 10 MB.");
  const r = await fetch("/api" + url, {
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    },
    body: file,
  });
  const data = await r.json();
  if (!r.ok) {
    redirectForAuth(data);
    throw Error(data.error);
  }
  return data.id as string;
}
