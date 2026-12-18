import { defineConfig, loadEnv } from "vite";
import { imageSources } from "./shared/avatar.ts";

export default defineConfig(({ mode }) => ({
  // NEXT_PUBLIC_* se compila en el cliente igual que VITE_*.
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  server: {
    port: 5174,
    proxy: { "/api": "http://localhost:3002" },
    headers: { "Content-Security-Policy": `img-src ${imageSources(loadEnv(mode, process.cwd(), "").NEXT_PUBLIC_AUTH_URL || "https://auth.edualex.uy")}` },
  },
}));
