import { describe, expect, it } from "vitest";

import { isSettled, needsCopiesToSettle, planSettlement } from "@/model/subscription/settlement";

import { prepaid, renewing } from "./fixtures";

describe("planSettlement", () => {
  it("avanza los cobros que pasaron y termina las prepagas vencidas con sus copias", () => {
    const gamePass = renewing({ id: "gp", nextChargeOn: "2025-11-18" });
    const ubisoft = prepaid({ id: "ubi", expiresOn: "2025-11-22" });
    const copies = [{ copyId: "ac", gameId: "ac-mirage", subscriptionId: "ubi", lostAt: null, lostReason: null }];

    const settlement = planSettlement([gamePass, ubisoft], copies, "2025-11-23");

    expect(settlement).toEqual({
      charges: [{ id: "gp", nextChargeOn: "2025-12-18" }],
      ends: [{ id: "ubi", plan: { endedOn: "2025-11-22", lostCopyIds: ["ac"] } }],
    });
  });

  it("al día no cambia nada, y las terminadas no cuentan", () => {
    const subscriptions = [renewing({ nextChargeOn: "2025-11-18" }), prepaid({ expiresOn: "2025-11-01", endedOn: "2025-11-01" })];

    const settlement = planSettlement(subscriptions, [], "2025-11-18");

    expect(isSettled(settlement)).toBe(true);
  });
});

describe("needsCopiesToSettle", () => {
  it("solo hace falta leer copias si alguna prepaga venció", () => {
    const subscriptions = [renewing({ nextChargeOn: "2025-11-01" }), prepaid({ expiresOn: "2025-11-22" })];

    const before = needsCopiesToSettle(subscriptions, "2025-11-22");
    const after = needsCopiesToSettle(subscriptions, "2025-11-23");

    expect([before, after]).toEqual([false, true]);
  });
});
