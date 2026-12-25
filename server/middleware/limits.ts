import { rateLimit } from "express-rate-limit";

// Un grupo entero suele compartir la IP de la institución: los topes cubren a
// varias clases a la vez y solo frenan el abuso automatizado.
const windowMs = 10 * 60_000;
const options = {
  windowMs,
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  message: { error: "Hay demasiadas solicitudes desde esta conexión. Esperá unos minutos y volvé a intentar." },
};

/** Los enlaces son cortos: solo cuentan las búsquedas fallidas (404). */
export const lookupLimit = rateLimit({
  ...options,
  limit: 100,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 404,
});

/** Las cargas consumen la cuota del docente antes de que exista una entrega. */
export const uploadLimit = rateLimit({ ...options, limit: 300 });

export const submitLimit = rateLimit({ ...options, limit: 600 });
