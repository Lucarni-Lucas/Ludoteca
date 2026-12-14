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
