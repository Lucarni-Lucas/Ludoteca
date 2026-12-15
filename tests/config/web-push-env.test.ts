import { afterEach, describe, expect, it, vi } from "vitest";

import { parseEpicEnv, parseWebPushEnv } from "@/config/env";

const validWebPush = {
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: "clave-publica",
  VAPID_PRIVATE_KEY: "clave-privada",
  VAPID_SUBJECT: "mailto:contacto@ludoteca.test",
};

describe("parseWebPushEnv", () => {
  it("devuelve las claves y los hosts por defecto de Chrome, Firefox, Safari y Edge", () => {
    const source = validWebPush;

    const env = parseWebPushEnv(source);

    expect(env).toEqual({
      ...validWebPush,
      WEB_PUSH_ALLOWED_HOSTS: ["fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"],
    });
  });

  it("lee una lista de hosts separada por comas, sin espacios ni mayúsculas", () => {
    const source = { ...validWebPush, WEB_PUSH_ALLOWED_HOSTS: " 127.0.0.1, Push.Example.test ,," };

    const env = parseWebPushEnv(source);

    expect(env.WEB_PUSH_ALLOWED_HOSTS).toEqual(["127.0.0.1", "push.example.test"]);
  });

  it("acepta un contacto https", () => {
    const source = { ...validWebPush, VAPID_SUBJECT: "https://ludoteca.test" };

    const env = parseWebPushEnv(source);

    expect(env.VAPID_SUBJECT).toBe("https://ludoteca.test");
  });

  it("nombra la clave privada cuando falta, sin mostrar las otras", () => {
    const source = { ...validWebPush, VAPID_PRIVATE_KEY: "" };

    const parse = () => parseWebPushEnv(source);

    expect(parse).toThrow(/VAPID_PRIVATE_KEY/);
    expect(parse).not.toThrow(/clave-publica/);
  });

  it("rechaza un contacto que no es mailto ni https", () => {
    const source = { ...validWebPush, VAPID_SUBJECT: "contacto@ludoteca.test" };

    const parse = () => parseWebPushEnv(source);

    expect(parse).toThrow(/VAPID_SUBJECT/);
  });

  it("rechaza una clave pública pegada con comillas", () => {
    const source = { ...validWebPush, NEXT_PUBLIC_VAPID_PUBLIC_KEY: '"clave-publica"' };

    const parse = () => parseWebPushEnv(source);

    expect(parse).toThrow(/NEXT_PUBLIC_VAPID_PUBLIC_KEY/);
  });

  it("rechaza una clave privada con un espacio al final", () => {
    const source = { ...validWebPush, VAPID_PRIVATE_KEY: "clave-privada " };

    const parse = () => parseWebPushEnv(source);

    expect(parse).toThrow(/VAPID_PRIVATE_KEY/);
  });
});

describe("findWebPushEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("devuelve null cuando falta la clave privada, sin lanzar", async () => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", validWebPush.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    vi.stubEnv("VAPID_SUBJECT", validWebPush.VAPID_SUBJECT);
    const { findWebPushEnv } = await import("@/config/env");

    const env = findWebPushEnv();

    expect(env).toBeNull();
  });

  it("devuelve las claves cuando están configuradas", async () => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", validWebPush.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
    vi.stubEnv("VAPID_PRIVATE_KEY", validWebPush.VAPID_PRIVATE_KEY);
    vi.stubEnv("VAPID_SUBJECT", validWebPush.VAPID_SUBJECT);
    const { findWebPushEnv } = await import("@/config/env");

    const env = findWebPushEnv();

    expect(env?.VAPID_PRIVATE_KEY).toBe(validWebPush.VAPID_PRIVATE_KEY);
  });

  it("con una clave entre comillas no activa los avisos y el log dice cuál y por qué, una vez y sin su valor", async () => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", `"${validWebPush.NEXT_PUBLIC_VAPID_PUBLIC_KEY}"`);
    vi.stubEnv("VAPID_PRIVATE_KEY", validWebPush.VAPID_PRIVATE_KEY);
    vi.stubEnv("VAPID_SUBJECT", validWebPush.VAPID_SUBJECT);
    const { logger } = await import("@/shared/logger");
    const logError = vi.spyOn(logger, "error").mockImplementation(() => undefined);
    const { findWebPushEnv } = await import("@/config/env");

    const envs = [findWebPushEnv(), findWebPushEnv()];

    expect(envs).toEqual([null, null]);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith("Las variables de Web Push no son válidas: los avisos quedan apagados", {
      problems: ["NEXT_PUBLIC_VAPID_PUBLIC_KEY: tiene comillas o espacios: cargá solo la clave, tal como la imprime web-push"],
    });
    expect(JSON.stringify(logError.mock.calls)).not.toContain(validWebPush.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
  });

  it("sin ninguna variable VAPID no registra nada: los avisos están apagados a propósito", async () => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", undefined);
    vi.stubEnv("VAPID_PRIVATE_KEY", undefined);
    vi.stubEnv("VAPID_SUBJECT", undefined);
    const { logger } = await import("@/shared/logger");
    const logError = vi.spyOn(logger, "error").mockImplementation(() => undefined);
    const { findWebPushEnv } = await import("@/config/env");

    const env = findWebPushEnv();

    expect(env).toBeNull();
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("parseEpicEnv", () => {
  it("usa la dirección pública de los gratis de Epic cuando no está definida", () => {
    const source = {};

    const env = parseEpicEnv(source);

    expect(env.EPIC_FREE_GAMES_URL).toBe(
      "https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions",
    );
  });

  it("devuelve la dirección que se le pasa", () => {
    const source = { EPIC_FREE_GAMES_URL: "http://127.0.0.1:4100/freeGamesPromotions" };

    const env = parseEpicEnv(source);

    expect(env).toEqual(source);
  });

  it("rechaza una dirección inválida", () => {
    const source = { EPIC_FREE_GAMES_URL: "no-es-una-url" };

    const parse = () => parseEpicEnv(source);

    expect(parse).toThrow(/EPIC_FREE_GAMES_URL/);
  });
});
