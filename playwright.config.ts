import { defineConfig } from "@playwright/test";

import {
  APP_ENV,
  APP_PORT,
  APP_URL,
  AUTH_PORT,
  DB_CONTROL_PORT,
  EPIC_PORT,
  IGDB_PORT,
  PUSH_PORT,
  STEAM_PORT,
} from "./tests/e2e/support/constants.ts";

const BUILD_AND_START_TIMEOUT_MS = 5 * 60 * 1000;
const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  // El servidor de Auth falso guarda en memoria con qué cuenta se «ingresa».
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
  },
  projects: [
    // Los tests con @desktop o @mobile describen algo que solo existe en ese ancho.
    // En inglés corren solo los de idioma (@i18n): el resto de la app ya se recorre en español (design.md §13).
    // Sin service worker, como hasta `08`: solo `pwa.spec.ts` lo permite (`08` design.md §16).
    { name: "mobile-es", grepInvert: [/@desktop/, /@i18n/], use: { viewport: MOBILE, locale: "es-AR", serviceWorkers: "block" } },
    { name: "desktop-es", grepInvert: [/@mobile/, /@i18n/], use: { viewport: DESKTOP, locale: "es-AR", serviceWorkers: "block" } },
    { name: "mobile-en", grep: /@i18n/, grepInvert: /@desktop/, use: { viewport: MOBILE, locale: "en-US", serviceWorkers: "block" } },
    { name: "desktop-en", grep: /@i18n/, grepInvert: /@mobile/, use: { viewport: DESKTOP, locale: "en-US", serviceWorkers: "block" } },
  ],
  webServer: [
    {
      command: "node tests/e2e/support/db-server.mts",
      port: DB_CONTROL_PORT,
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/support/auth-server.mts",
      port: AUTH_PORT,
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/support/igdb-server.mts",
      port: IGDB_PORT,
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/support/steam-server.mts",
      port: STEAM_PORT,
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/support/push-server.mts",
      port: PUSH_PORT,
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/support/epic-server.mts",
      port: EPIC_PORT,
      reuseExistingServer: false,
    },
    {
      // Con el build de producción: las variables públicas se fijan al compilar, y es lo que se despliega.
      // Fuera del CI, build-app.mts reusa el último build de e2e si el código no cambió.
      command: `node tests/e2e/support/build-app.mts && npx next start -p ${APP_PORT}`,
      url: `${APP_URL}/login`,
      timeout: BUILD_AND_START_TIMEOUT_MS,
      reuseExistingServer: false,
      env: APP_ENV,
    },
  ],
});
