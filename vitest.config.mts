import path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          // Cada test de persistencia levanta su propio Postgres en memoria.
          hookTimeout: 30_000,
          include: [
            "tests/{adapter,app,config,model,persistence,security,service,shared,styles}/**/*.test.{ts,tsx}",
            "tests/i18n/**/*.test.ts",
          ],
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["tests/{components,device,hooks}/**/*.test.{ts,tsx}", "tests/i18n/**/*.test.tsx"],
          setupFiles: ["tests/setup-dom.ts"],
        },
      },
    ],
  },
});
