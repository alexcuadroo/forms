import { syncOwner } from "../repositories/owners.ts";
import { fail } from "../errors.ts";
import type { User } from "../models/entities.ts";
import type { RequestHandler } from "express";
import { readAccess } from "../auth.ts";
import { authUrl, loginUrl } from "../config.ts";
import { avatarUrl } from "../../shared/avatar.ts";

export const authenticate: RequestHandler = async (req, res, next) => {
  const { access, setCookies } = await readAccess(req);
  for (const cookie of setCookies) res.append("Set-Cookie", cookie);

  if (!access.authenticated)
    return res
      .status(401)
      .json({ error: "Iniciá sesión.", login: loginUrl() });
  if (!access.allowed)
    return res.status(403).json({
      error: "No tenés acceso a esta aplicación.",
      denied: true,
      reason: access.reason,
    });

  const u = access.user;
  if (!u?.id)
    fail(503, "El servicio de autenticación devolvió una respuesta inválida.");
  if (!access.membership)
    fail(503, "El servicio de autenticación no devolvió la membresía.");

  const user: User = {
    id: u.id,
    name: u.name,
    image: avatarUrl(u.image, authUrl),
    role: access.membership.roles[0]?.slug ?? "user",
    plan: access.membership.plan?.slug ?? "gratis",
  };
  req.user = user;
  await syncOwner(user);
  next();
};
