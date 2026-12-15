import { describe, expect, it } from "vitest";

import { formatMoney } from "@/model/game/price-seen";

describe("formatMoney", () => {
  it("escribe el código y el número sin separador de miles ni centavos en cero", () => {
    const amounts = [formatMoney(1000, "ARS", ","), formatMoney(12000, "ARS", ",")];

    const texts = amounts;

    expect(texts).toEqual(["ARS 1000", "ARS 12000"]);
  });

  it("usa el separador decimal del idioma", () => {
    const price = 12.5;

    const texts = [formatMoney(price, "USD", ","), formatMoney(price, "USD", ".")];

    expect(texts).toEqual(["USD 12,50", "USD 12.50"]);
  });
});
