import { describe, expect, it } from "vitest";

import { settleCharge } from "@/model/subscription/billing";

import { renewing } from "./fixtures";

describe("settleCharge", () => {
  it("Pasó el cobro", () => {
    const gamePass = renewing({ nextChargeOn: "2025-11-18", billingDay: 18 });

    const next = settleCharge(gamePass, "2025-11-19");

    expect(next).toBe("2025-12-18");
  });

  it("el mismo día del cobro todavía no cambia", () => {
    const gamePass = renewing({ nextChargeOn: "2025-11-18" });

    const next = settleCharge(gamePass, "2025-11-18");

    expect(next).toBe("2025-11-18");
  });

  it("un cobro del 31 de enero pasa al 28 de febrero y vuelve al 31 en marzo", () => {
    const monthly = renewing({ nextChargeOn: "2026-01-31", billingDay: 31 });

    const february = settleCharge(monthly, "2026-02-01");
    const march = settleCharge({ ...monthly, nextChargeOn: february }, "2026-03-01");

    expect([february, march]).toEqual(["2026-02-28", "2026-03-31"]);
  });

  it("un cobro anual del 29 de febrero pasa al 28 de febrero del año siguiente", () => {
    const yearly = renewing({ periodMonths: 12, nextChargeOn: "2028-02-29", billingDay: 29 });

    const next = settleCharge(yearly, "2028-03-01");

    expect(next).toBe("2029-02-28");
  });

  it("con tres períodos atrasados avanza de una hasta hoy o después", () => {
    const gamePass = renewing({ nextChargeOn: "2025-08-18" });

    const next = settleCharge(gamePass, "2025-11-19");

    expect(next).toBe("2025-12-18");
  });

  it("avanza tres meses en una trimestral y seis en una semestral", () => {
    const quarterly = renewing({ periodMonths: 3, nextChargeOn: "2025-11-18" });
    const halfYearly = renewing({ periodMonths: 6, nextChargeOn: "2025-11-18" });

    const nextQuarter = settleCharge(quarterly, "2025-11-19");
    const nextHalf = settleCharge(halfYearly, "2025-11-19");

    expect([nextQuarter, nextHalf]).toEqual(["2026-02-18", "2026-05-18"]);
  });
});
