import { defineConfig } from "vite";

export default defineConfig({
  // NEXT_PUBLIC_* se compila en el cliente igual que VITE_*.
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  server: { proxy: { "/api": "http://localhost:3002" } },
});
