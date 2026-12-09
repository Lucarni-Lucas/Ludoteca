import { describe, expect, it } from "vitest";

import {
  latestPriceSeen,
  type PriceSeen,
  priceAge,
  priceParts,
  showsWhereToBuy,
  validatePriceSeen,
} from "@/model/game/price-seen";
import {
  InvalidCurrencyError,
  PriceCurrencyMissingError,
  PriceSeenDateInFutureError,
} from "@/model/game/price-seen-errors";

import { buildCopy } from "./library-fixtures";

const TODAY = "2026-12-09";
const NOTHING = { url: null, price: null, currency: null, seenOn: null };

function priceSeen(overrides: Partial<PriceSeen> = {}): PriceSeen {
  return {
    id: "precio",
    storeId: "steam",
    storeName: "Steam",
    url: null,
    price: 1000,
    currency: "ARS",
    seenOn: "2026-11-05",
    addedAt: "2026-11-05T12:00:00.000Z",
    ...overrides,
  };
}

describe("validatePriceSeen", () => {
  it("Precio sin moneda", () => {
    const details = { ...NOTHING, price: 1000 };

    const validate = () => validatePriceSeen(details, TODAY);

    expect(validate).toThrow(PriceCurrencyMissingError);
  });

  it("Solo la tienda", () => {
    const details = NOTHING;

    const valid = validatePriceSeen(details, TODAY);

    expect(valid).toEqual({ url: null, price: null, currency: null, seenOn: TODAY });
  });

  it("con precio, moneda, link y fecha los conserva", () => {
    const details = { url: "https://store.steampowered.com/app/2379780", price: 1000, currency: "ARS", seenOn: "2026-11-05" };

    const valid = validatePriceSeen(details, TODAY);

    expect(valid).toEqual(details);
  });

  it("descarta una moneda sin precio", () => {
    const details = { ...NOTHING, currency: "USD" };

    const valid = validatePriceSeen(details, TODAY);

    expect(valid.currency).toBeNull();
  });

  it("rechaza una fecha posterior a hoy", () => {
    const details = { ...NOTHING, seenOn: "2026-12-10" };

    const validate = () => validatePriceSeen(details, TODAY);

    expect(validate).toThrow(PriceSeenDateInFutureError);
  });

  it("rechaza una moneda que no es un código de tres letras", () => {
    const details = { ...NOTHING, price: 1000, currency: "pesos" };

    const validate = () => validatePriceSeen(details, TODAY);

    expect(validate).toThrow(InvalidCurrencyError);
  });
});

describe("priceAge", () => {
  it("Precio de hace dos meses", () => {
    const seenOn = "2026-10-09";

    const age = priceAge(seenOn, TODAY);

    expect(age).toEqual({ unit: "months", count: 2 });
  });

  it("no avisa con 30 días", () => {
    const seenOn = "2026-11-09";

    const age = priceAge(seenOn, TODAY);

    expect(age).toBeNull();
  });

  it.each([
    { name: "con 31 días avisa como hace 1 mes", seenOn: "2026-11-08", expected: { unit: "months", count: 1 } },
    { name: "13 meses da 1 año", seenOn: "2025-11-09", expected: { unit: "years", count: 1 } },
    { name: "cuenta meses calendario enteros", seenOn: "2026-10-10", expected: { unit: "months", count: 1 } },
  ])("$name", ({ seenOn, expected }) => {
    const seen = seenOn;

    const age = priceAge(seen, TODAY);

    expect(age).toEqual(expected);
  });
});

describe("latestPriceSeen", () => {
  it("devuelve lo visto más recientemente", () => {
    const older = priceSeen({ id: "viejo", seenOn: "2026-09-01" });
    const newer = priceSeen({ id: "nuevo", seenOn: "2026-11-05" });

    const latest = latestPriceSeen([older, newer]);

    expect(latest?.id).toBe("nuevo");
  });

  it("desempata por cuándo se anotó", () => {
    const first = priceSeen({ id: "primero", addedAt: "2026-11-05T10:00:00.000Z" });
    const second = priceSeen({ id: "segundo", addedAt: "2026-11-05T11:00:00.000Z" });

    const latest = latestPriceSeen([first, second]);

    expect(latest?.id).toBe("segundo");
  });

  it("sin nada anotado devuelve null", () => {
    const latest = latestPriceSeen([]);

    expect(latest).toBeNull();
  });
});

describe("showsWhereToBuy", () => {
  it("se muestra con solo una copia Familia", () => {
    const game = { copies: [buildCopy({ kind: "family" })], pricesSeen: [priceSeen()] };

    const shows = showsWhereToBuy(game);

    expect(shows).toBe(true);
  });

  it("no se muestra con una copia propia vigente", () => {
    const game = { copies: [buildCopy()], pricesSeen: [priceSeen()] };

    const shows = showsWhereToBuy(game);

    expect(shows).toBe(false);
  });

  it("no se muestra sin nada anotado", () => {
    const game = { copies: [] };

    const shows = showsWhereToBuy(game);

    expect(shows).toBe(false);
  });

  it("vuelve a mostrarse si la copia propia quedó marcada «Ya no lo tengo»", () => {
    const game = { copies: [buildCopy({ lostAt: "2026-01-01", lostReason: "sold" })], pricesSeen: [priceSeen()] };

    const shows = showsWhereToBuy(game);

    expect(shows).toBe(true);
  });
});

describe("priceParts", () => {
  it("un precio entero no lleva centavos", () => {
    const parts = priceParts(1000);

    expect(parts).toEqual({ whole: "1000", cents: "" });
  });

  it("separa los centavos", () => {
    const parts = priceParts(19.99);

    expect(parts).toEqual({ whole: "19", cents: "99" });
  });

  it("completa los centavos con un cero", () => {
    const parts = priceParts(19.5);

    expect(parts).toEqual({ whole: "19", cents: "50" });
  });
});
