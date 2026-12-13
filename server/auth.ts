import {
  AuthServiceError,
  getAppAccessWithHeaders,
  getServerSessionWithHeaders,
} from "@alexndh/auth/server";
import type { Request } from "express";
import {
  authApp,
  authInternalUrl,
  authServiceToken,
  authTimeoutMs,
  origin,
} from "./config.ts";
import { fail } from "./errors.ts";

function requestHeaders(req: Request) {
  const headers = new Headers();
  if (req.headers.cookie) headers.set("cookie", req.headers.cookie);
  return headers;
}

function options(req: Request) {
  return {
    appSlug: authApp,
    internalUrl: authInternalUrl,
    serviceToken: authServiceToken(),
    timeoutMs: authTimeoutMs,
    headers: requestHeaders(req),
  };
}

function unavailable(): never {
  return fail(503, "El servicio de autenticación no está disponible.");
}

/** Falla cerrado ante cualquier problema de configuración o red del SDK. */
async function guard<T>(operation: Promise<T>) {
  try {
    return await operation;
  } catch (error) {
    if (error instanceof AuthServiceError) unavailable();
    throw error;
  }
}

/** Acceso de la sesión actual a esta app, con los Set-Cookie de renovación. */
export function readAccess(req: Request) {
  return guard(getAppAccessWithHeaders(options(req)));
}

/** Sesión actual, con los Set-Cookie de renovación. */
export function readSession(req: Request) {
  return guard(getServerSessionWithHeaders(options(req)));
}

/**
 * Reenvía la cookie al auth central y devuelve los Set-Cookie que borran la
 * sesión compartida. La app no mantiene cookies propias.
 */
export async function revokeSession(req: Request) {
  let response: Response;
  try {
    response = await fetch(`${authInternalUrl}/api/auth/sign-out`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        cookie: req.headers.cookie || "",
        origin: req.get("Origin") || origin,
      },
      body: "{}",
      signal: AbortSignal.timeout(authTimeoutMs),
    });
  } catch {
    unavailable();
  }
  if (!response.ok) unavailable();
  return response.headers.getSetCookie();
}
