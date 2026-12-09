import { describe, expect, it } from "vitest";

import { duplicateWarningSchema, priceSeenSchema } from "@/app/(app)/games/[id]/game-schemas";
import { parseInput } from "@/shared/parse-input";

const GAME_ID = "00000000-0000-4000-8000-00000000000a";
const STORE_ID = "00000000-0000-4000-8000-00000000000b";

describe("duplicateWarningSchema", () => {
  it("acepta un juego y si se prende", () => {
    const input = { gameId: GAME_ID, on: true };

    const parsed = parseInput(duplicateWarningSchema, input);

    expect(parsed).toEqual(input);
  });

  it("rechaza un id que no es uuid", () => {
    const parse = () => parseInput(duplicateWarningSchema, { gameId: "civ", on: false });

    expect(parse).toThrow(expect.objectContaining({ code: "INVALID_REQUEST" }));
  });
});

describe("priceSeenSchema", () => {
  const VALID = { storeId: STORE_ID, otherStoreName: "", url: "", price: "", currency: "", seenOn: "" };

  it("acepta solo la tienda y deja vacío lo demás", () => {
    const parsed = parseInput(priceSeenSchema, VALID);

    expect(parsed).toEqual({ storeId: STORE_ID, otherStoreName: null, url: null, price: null, currency: null, seenOn: null });
  });

  it("pasa la moneda a mayúsculas y lee la coma decimal", () => {
    const parsed = parseInput(priceSeenSchema, { ...VALID, price: "19,99", currency: " usd " });

    expect(parsed).toMatchObject({ price: 19.99, currency: "USD" });
  });

  it.each([
    { name: "«pesos» como moneda", changes: { price: "1000", currency: "pesos" } },
    { name: "un link sin http ni https", changes: { url: "store.steampowered.com/app/2379780" } },
    { name: "un link ftp", changes: { url: "ftp://store.example.com" } },
    { name: "un precio negativo", changes: { price: "-1", currency: "ARS" } },
    { name: "un precio que no es número", changes: { price: "mil", currency: "ARS" } },
    { name: "una fecha con otro formato", changes: { seenOn: "05/11/2026" } },
    { name: "sin tienda", changes: { storeId: "" } },
  ])("rechaza $name", ({ changes }) => {
    const parse = () => parseInput(priceSeenSchema, { ...VALID, ...changes });

    expect(parse).toThrow(expect.objectContaining({ code: "INVALID_REQUEST" }));
  });
});
