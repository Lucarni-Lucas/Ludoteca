import { describe, expect, it } from "vitest";

import { resolveAccess } from "@/security/resolve-access";

describe("resolveAccess, el cron", () => {
  it("deja pasar sin sesión la ruta del cron, que exige su propio secreto", () => {
    const access = { pathname: "/api/cron/steam-sync", search: "", hasSession: false };

    const decision = resolveAccess(access);

    expect(decision).toEqual({ action: "allow" });
  });

  it.each(["/api/cron", "/api/cron/otra", "/api/cron/steam-sync/extra", "/api/import/file"])(
    "sigue mandando al ingreso %s sin sesión",
    (pathname) => {
      const access = { pathname, search: "", hasSession: false };

      const decision = resolveAccess(access);

      expect(decision.action).toBe("redirect");
    },
  );
});
