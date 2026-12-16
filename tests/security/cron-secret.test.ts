import { describe, expect, it } from "vitest";

import { isCronAuthorized, sameSecret } from "@/security/cron-secret";

const SECRET = "un-secreto-de-prueba-largo";

describe("sameSecret", () => {
  it("es verdadero con el mismo secreto", () => {
    const received = SECRET;

    const same = sameSecret(received, SECRET);

    expect(same).toBe(true);
  });

  it("es falso con otro largo, sin comparar byte a byte", () => {
    const received = `${SECRET}-otro`;

    const same = sameSecret(received, SECRET);

    expect(same).toBe(false);
  });
});

describe("isCronAuthorized", () => {
  it("acepta el encabezado Bearer con el secreto", () => {
    const authorization = `Bearer ${SECRET}`;

    const authorized = isCronAuthorized(authorization, SECRET);

    expect(authorized).toBe(true);
  });

  it("rechaza el secreto sin el prefijo Bearer", () => {
    const authorization = SECRET;

    const authorized = isCronAuthorized(authorization, SECRET);

    expect(authorized).toBe(false);
  });

  it("rechaza un pedido sin encabezado", () => {
    const authorization = null;

    const authorized = isCronAuthorized(authorization, SECRET);

    expect(authorized).toBe(false);
  });
});
