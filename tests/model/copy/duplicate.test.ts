import { describe, expect, it } from "vitest";

import { isDuplicate, listDuplicates, rearmedGameIds } from "@/model/copy/duplicate";

import { buildCopy, buildGame } from "../game/library-fixtures";

const EPIC_FREE = buildCopy({ id: "epic", storeName: "Epic Games", kind: "free", acquiredOn: "2020-05-14" });
const STEAM_PURCHASED = buildCopy({ id: "steam", acquiredOn: "2023-08-10" });

describe("isDuplicate", () => {
  it("Gratis en Epic y comprado en Steam", () => {
    const civilization = buildGame({ title: "Civilization VI", copies: [EPIC_FREE, STEAM_PURCHASED] });

    const duplicate = isDuplicate(civilization);

    expect(duplicate).toBe(true);
  });

  it("Aviso apagado", () => {
    const stardew = buildGame({
      title: "Stardew Valley",
      copies: [STEAM_PURCHASED, buildCopy({ id: "switch", storeName: "Nintendo eShop", kind: "physical" })],
      warnDuplicate: false,
    });

    const duplicate = isDuplicate(stardew);

    expect(duplicate).toBe(false);
  });

  it("Copias que no son propias", () => {
    const game = buildGame({
      copies: [STEAM_PURCHASED, buildCopy({ id: "game-pass", storeName: "Game Pass", kind: "subscription" })],
    });

    const duplicate = isDuplicate(game);

    expect(duplicate).toBe(false);
  });

  it("dos copias propias con una marcada «Ya no lo tengo» no es duplicado", () => {
    const sold = buildCopy({ id: "vendida", kind: "physical", lostAt: "2026-01-01", lostReason: "sold" });
    const game = buildGame({ copies: [STEAM_PURCHASED, sold] });

    const duplicate = isDuplicate(game);

    expect(duplicate).toBe(false);
  });

  it("con el aviso prendido explícitamente sigue siendo duplicado", () => {
    const game = buildGame({ copies: [EPIC_FREE, STEAM_PURCHASED], warnDuplicate: true });

    const duplicate = isDuplicate(game);

    expect(duplicate).toBe(true);
  });
});

describe("listDuplicates", () => {
  it("deja afuera un juego oculto", () => {
    const hidden = buildGame({ id: "oculto", title: "8BitMMO", hidden: true, copies: [EPIC_FREE, STEAM_PURCHASED] });

    const duplicates = listDuplicates([hidden]);

    expect(duplicates).toEqual([]);
  });

  it("es alfabética y trae solo las copias propias vigentes", () => {
    const family = buildCopy({ id: "familia", kind: "family" });
    const sold = buildCopy({ id: "vendida", kind: "physical", lostAt: "2026-01-01", lostReason: "sold" });
    const limbo = buildGame({ id: "limbo", title: "Limbo", copies: [EPIC_FREE, STEAM_PURCHASED] });
    const civilization = buildGame({
      id: "civ",
      title: "Civilization VI",
      copies: [EPIC_FREE, family, sold, STEAM_PURCHASED],
    });
    const single = buildGame({ id: "hades", title: "Hades", copies: [STEAM_PURCHASED] });

    const duplicates = listDuplicates([limbo, single, civilization]);

    expect(duplicates).toEqual([
      { id: "civ", title: "Civilization VI", copies: [EPIC_FREE, STEAM_PURCHASED] },
      { id: "limbo", title: "Limbo", copies: [EPIC_FREE, STEAM_PURCHASED] },
    ]);
  });
});

describe("rearmedGameIds", () => {
  it("devuelve los juegos que recibieron una copia Comprado, Gratis, Físico u Otro", () => {
    const added = [
      { libraryGameId: "comprado", kind: "purchased" },
      { libraryGameId: "gratis", kind: "free" },
      { libraryGameId: "fisico", kind: "physical" },
      { libraryGameId: "otro", kind: "other" },
    ] as const;

    const ids = rearmedGameIds(added);

    expect(ids).toEqual(["comprado", "gratis", "fisico", "otro"]);
  });

  it("devuelve cada juego una sola vez", () => {
    const added = [
      { libraryGameId: "civ", kind: "purchased" },
      { libraryGameId: "civ", kind: "free" },
    ] as const;

    const ids = rearmedGameIds(added);

    expect(ids).toEqual(["civ"]);
  });

  it("no devuelve ninguno por copias Familia o Suscripción", () => {
    const added = [
      { libraryGameId: "portal", kind: "family" },
      { libraryGameId: "forza", kind: "subscription" },
    ] as const;

    const ids = rearmedGameIds(added);

    expect(ids).toEqual([]);
  });
});
