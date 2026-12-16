import { pool } from "./database/connection.ts";
import { router as auth } from "./routes/auth.ts";
import { router as admin } from "./routes/admin.ts";
import { router as publicForms } from "./routes/public.ts";
import { checkOrigin } from "./middleware/origin.ts";
import { handleError } from "./middleware/errors.ts";
import { worksheetImports } from './routes/worksheet-imports.ts';
import express from "express";
import { authUrl } from "./config.ts";
import { imageSources } from "../shared/avatar.ts";
import path from "node:path";
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  const csp = `img-src ${imageSources(authUrl)}`;
  app.use((_req, res, next) => {
    res.set("Content-Security-Policy", csp);
    next();
  });
  app.use("/api", checkOrigin);
  app.use('/api/internal/v1/worksheet-imports', worksheetImports);
  app.use(express.json({ limit: "2mb" }));
  app.get("/api/health", async (_req, res) => {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  });
  app.use("/api", auth);
  app.use("/api/admin", admin);
  app.use("/api/public/:slug", publicForms);
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "Ruta desconocida." }),
  );
  app.use(express.static(path.resolve("dist")));
  app.get("/{*path}", (_req, res) =>
    res.sendFile(path.resolve("dist/index.html")),
  );
  app.use(handleError);
  return app;
}
