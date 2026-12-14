import { describe, expect, it } from "vitest";

import { monthlyTotals, nextCharge, nextExpiry } from "@/model/subscription/totals";

import { prepaid, renewing } from "./fixtures";

const GAME_PASS = renewing({ id: "gp", name: "Game Pass", price: 1000, currency: "ARS", periodMonths: 1 });
const SWITCH_ONLINE = renewing({
  id: "nso",
  name: "Nintendo Switch Online",
  price: 12000,
  currency: "ARS",
  periodMonths: 12,
  nextChargeOn: "2026-06-09",
});
const HUMBLE = renewing({ id: "hc", name: "Humble Choice", price: 12, currency: "USD", nextChargeOn: "2025-12-02" });

describe("monthlyTotals", () => {
  it("Mensual más anual", () => {
    const subscriptions = [GAME_PASS, SWITCH_ONLINE];

    const totals = monthlyTotals(subscriptions);

    expect(totals).toEqual([{ currency: "ARS", amount: 2000, count: 2, missingPrices: 0 }]);
  });

  it("Dos monedas", () => {
    const subscriptions = [HUMBLE, GAME_PASS, SWITCH_ONLINE];

    const totals = monthlyTotals(subscriptions);

    expect(totals).toEqual([
      { currency: "ARS", amount: 2000, count: 2, missingPrices: 0 },
      { currency: "USD", amount: 12, count: 1, missingPrices: 0 },
    ]);
  });

  it("Precio sin cargar", () => {
    const subscriptions = [GAME_PASS, { ...HUMBLE, price: null }];

    const totals = monthlyTotals(subscriptions);

    expect(totals[1]).toEqual({ currency: "USD", amount: 0, count: 1, missingPrices: 1 });
  });

  it("no suma las terminadas ni las que no se renuevan", () => {
    const subscriptions = [GAME_PASS, { ...HUMBLE, endedOn: "2025-10-01" }, prepaid()];

    const totals = monthlyTotals(subscriptions);

    expect(totals).toEqual([{ currency: "ARS", amount: 1000, count: 1, missingPrices: 0 }]);
  });

  it("divide por 3 una trimestral y redondea a centavos", () => {
    const subscriptions = [renewing({ price: 100, periodMonths: 3, currency: "EUR" })];

    const totals = monthlyTotals(subscriptions);

    expect(totals[0].amount).toBeCloseTo(33.33, 2);
  });

  it("sin suscripciones no hay totales", () => {
    const subscriptions = [prepaid()];

    const totals = monthlyTotals(subscriptions);

    expect(totals).toEqual([]);
  });
});

describe("nextCharge y nextExpiry", () => {
  it("Tarjetas de resumen", () => {
    const subscriptions = [SWITCH_ONLINE, GAME_PASS, HUMBLE, prepaid(), prepaid({ id: "tm", name: "Trackmania", expiresOn: "2027-01-14" })];

    const charge = nextCharge(subscriptions);
    const expiry = nextExpiry(subscriptions);

    expect([charge?.name, charge?.nextChargeOn]).toEqual(["Game Pass", "2025-11-18"]);
    expect([expiry?.name, expiry?.expiresOn]).toEqual(["Ubisoft+", "2025-11-22"]);
  });

  it("no tiene en cuenta las terminadas", () => {
    const subscriptions = [{ ...GAME_PASS, endedOn: "2025-10-01" }, { ...prepaid(), endedOn: "2025-10-01" }];

    const summary = [nextCharge(subscriptions), nextExpiry(subscriptions)];

    expect(summary).toEqual([null, null]);
  });
});
