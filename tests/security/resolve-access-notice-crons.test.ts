import { describe, expect, it } from "vitest";

import { resolveAccess } from "@/security/resolve-access";

describe("resolveAccess, los crons de avisos", () => {
  it.each(["/api/cron/notices", "/api/cron/epic-free"])("deja pasar sin sesión %s, que exige su propio secreto", (pathname) => {
    const access = { pathname, search: "", hasSession: false };

    const decision = resolveAccess(access);

    expect(decision).toEqual({ action: "allow" });
  });

  it.each(["/api/cron/notices/extra", "/api/cron/epic"])("sigue mandando al ingreso %s sin sesión", (pathname) => {
    const access = { pathname, search: "", hasSession: false };

    const decision = resolveAccess(access);

    expect(decision.action).toBe("redirect");
  });
});
