import { describe, expect, it } from "vitest";

import { offlineScreenOf, reconnectProbeInterval, shellMode } from "@/model/device/offline-screen";

const HADES_ID = "6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b";

describe("offlineScreenOf", () => {
  it.each(["/library", "/"])("pinta la biblioteca en %s", (pathname) => {
    const screen = offlineScreenOf(pathname);

    expect(screen).toEqual({ kind: "library" });
  });

  it("pinta «¿Lo tengo?» en /check", () => {
    const screen = offlineScreenOf("/check");

    expect(screen).toEqual({ kind: "check" });
  });

  it("pinta la ficha en /games/<uuid>", () => {
    const screen = offlineScreenOf(`/games/${HADES_ID}`);

    expect(screen).toEqual({ kind: "game", gameId: HADES_ID });
  });

  it("da «no encontrado» en /games/no-es-uuid, como con conexión", () => {
    const screen = offlineScreenOf("/games/no-es-uuid");

    expect(screen).toEqual({ kind: "notFound" });
  });

  it.each(["/add", "/import", "/stores", "/settings/account", "/subscriptions"])(
    "dice que %s necesita conexión",
    (pathname) => {
      const screen = offlineScreenOf(pathname);

      expect(screen).toEqual({ kind: "needsConnection" });
    },
  );
});

describe("shellMode", () => {
  it("da offline sin señal", () => {
    const mode = shellMode(false);

    expect(mode).toBe("offline");
  });

  it("da slow con señal: la página venció el tiempo máximo", () => {
    const mode = shellMode(true);

    expect(mode).toBe("slow");
  });
});

describe("reconnectProbeInterval", () => {
  it("prueba cada 30 s sin conexión", () => {
    const interval = reconnectProbeInterval("offline");

    expect(interval).toBe(30_000);
  });

  it("prueba cada 10 s si la página fue lenta", () => {
    const interval = reconnectProbeInterval("slow");

    expect(interval).toBe(10_000);
  });
});
