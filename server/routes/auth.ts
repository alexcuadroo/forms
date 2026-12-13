import express from "express";
import { readAccess, readSession, revokeSession } from "../auth.ts";

export const router = express.Router();

router.get("/session", async (req, res) => {
  const { session, setCookies } = await readSession(req);
  for (const cookie of setCookies) res.append("Set-Cookie", cookie);
  res.json({ authenticated: Boolean(session), user: session?.user ?? null });
});

router.get("/access", async (req, res) => {
  const { access, setCookies } = await readAccess(req);
  for (const cookie of setCookies) res.append("Set-Cookie", cookie);
  res.json(access);
});

router.post("/logout", async (req, res) => {
  const setCookies = await revokeSession(req);
  for (const cookie of setCookies) res.append("Set-Cookie", cookie);
  res.status(204).end();
});
