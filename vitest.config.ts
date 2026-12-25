import { defineConfig } from "vitest/config";

// Las pruebas de tests/*.test.ts usan el runner de Node; estas necesitan DOM.
export default defineConfig({
  test: { environment: "jsdom", include: ["tests/ui/**/*.test.{ts,tsx}"], setupFiles: "tests/ui/setup.ts" },
});
