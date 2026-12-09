import { describe, expect, it } from "vitest";

import { assertCurrencyCode, matchesCurrency, orderCurrencies } from "@/model/game/currency";
import { InvalidCurrencyError } from "@/model/game/price-seen-errors";

const EURO = { code: "EUR", name: "Euro" };
const PESO = { code: "ARS", name: "Peso argentino" };
const DOLAR = { code: "USD", name: "Dólar estadounidense" };
const REAL = { code: "BRL", name: "Real brasileño" };
const YEN = { code: "JPY", name: "Yen" };

describe("matchesCurrency", () => {
  it("Buscar una moneda", () => {
    const options = [PESO, DOLAR, EURO];

    const found = options.filter((option) => matchesCurrency(option, "euro"));

    expect(found).toEqual([EURO]);
  });

  it("busca por código", () => {
    const options = [PESO, DOLAR, EURO];

    const found = options.filter((option) => matchesCurrency(option, "usd"));

    expect(found).toEqual([DOLAR]);
  });

  it("busca por nombre sin acentos", () => {
    const options = [PESO, DOLAR, REAL];

    const found = options.filter((option) => matchesCurrency(option, "dolar"));

    expect(found).toEqual([DOLAR]);
  });
});

describe("orderCurrencies", () => {
  it("pone ARS y USD primero y el resto por código", () => {
    const options = [YEN, EURO, DOLAR, REAL, PESO];

    const ordered = orderCurrencies(options);

    expect(ordered.map(({ code }) => code)).toEqual(["ARS", "USD", "BRL", "EUR", "JPY"]);
  });
});

describe("assertCurrencyCode", () => {
  it("acepta un código de tres letras", () => {
    const code = assertCurrencyCode("EUR");

    expect(code).toBe("EUR");
  });

  it.each(["pesos", "AR", "AR1", "ars"])("rechaza «%s»", (value) => {
    const assert = () => assertCurrencyCode(value);

    expect(assert).toThrow(InvalidCurrencyError);
  });
});
