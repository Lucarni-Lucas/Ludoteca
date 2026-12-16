import { describe, expect, it } from "vitest";

import { EPIC_ENV_KEYS, parseWebPushEnv, WEB_PUSH_ENV_KEYS } from "@/config/env";

import { APP_ENV } from "../e2e/support/constants";

const LOOPBACK = "127.0.0.1";

describe("las variables de los e2e", () => {
  it("definen todas las de Web Push, para no leer ninguna del .env.local", () => {
    const defined = Object.keys(APP_ENV);

    const missing = WEB_PUSH_ENV_KEYS.filter((key) => !defined.includes(key));

    expect(missing).toEqual([]);
  });

  it("definen todas las de Epic, para no pedirle nada a Epic real", () => {
    const defined = Object.keys(APP_ENV);

    const missing = EPIC_ENV_KEYS.filter((key) => !defined.includes(key));

    expect(missing).toEqual([]);
  });

  it("solo permiten mandar notificaciones al servidor falso", () => {
    const source = APP_ENV;

    const env = parseWebPushEnv(source);

    expect(env.WEB_PUSH_ALLOWED_HOSTS).toEqual([LOOPBACK]);
  });

  it("piden los gratis de Epic al servidor falso", () => {
    const source = APP_ENV;

    const url = new URL(source.EPIC_FREE_GAMES_URL);

    expect(url.hostname).toBe(LOOPBACK);
  });
});
