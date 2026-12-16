import { describe, expect, it } from "vitest";

import { type EpicFreeGame, epicSearchTitle, resolveEpicFreeGames } from "@/model/notification/epic-free";

function freeGame(title: string, overrides: Partial<EpicFreeGame> = {}): EpicFreeGame {
  return {
    offerId: `oferta-${title}`,
    namespace: "envoltorio-de-epic",
    itemIds: ["item-envoltorio"],
    imageNamespaces: [],
    title,
    storeUrl: "https://store.epicgames.com/free-games",
    startsAt: "2026-12-10T16:00:00.000Z",
    endsAt: "2026-12-17T16:00:00.000Z",
    key: `clave-${title}`,
    ...overrides,
  };
}

const searchResult = (igdbId: number, title: string, baseIgdbId = igdbId) => ({ igdbId, baseIgdbId, title, year: 2024, coverUrl: null });
const NONE = { byUid: new Map<string, number>(), baseOf: new Map<number, number>(), byTitle: new Map() };

describe("resolveEpicFreeGames", () => {
  it("cruza por un ID de la oferta y usa el juego base", () => {
    const tandem = freeGame("Tandem: A Tale of Shadows", { namespace: "d1a3ff292b2f4ee289a83d7a91ae3458" });
    const answers = { ...NONE, byUid: new Map([["d1a3ff292b2f4ee289a83d7a91ae3458", 777]]), baseOf: new Map([[777, 700]]) };

    const [resolved] = resolveEpicFreeGames([tandem], answers);

    expect(resolved.igdbId).toBe(700);
  });

  it("cruza por el catálogo de las imágenes cuando los IDs son del envoltorio", () => {
    const skull = freeGame("Skull and Bones Deluxe Edition", { imageNamespaces: ["0c05e0889c3e42a4be1d81077d6e653a"] });
    const answers = { ...NONE, byUid: new Map([["0c05e0889c3e42a4be1d81077d6e653a", 136625]]), baseOf: new Map([[136625, 136625]]) };

    const [resolved] = resolveEpicFreeGames([skull], answers);

    expect(resolved.igdbId).toBe(136625);
  });

  it("busca «Skull and Bones Deluxe Edition» como «Skull and Bones» y cruza un único resultado idéntico", () => {
    const skull = freeGame("Skull and Bones Deluxe Edition");
    const answers = { ...NONE, byTitle: new Map([["Skull and Bones", [searchResult(136625, "Skull and Bones"), searchResult(2, "Skull Island")]]]) };

    const [resolved] = resolveEpicFreeGames([skull], answers);

    expect(epicSearchTitle(skull.title)).toBe("Skull and Bones");
    expect(resolved.igdbId).toBe(136625);
  });

  it("con dos resultados idénticos no cruza", () => {
    const doom = freeGame("Doom");
    const answers = { ...NONE, byTitle: new Map([["Doom", [searchResult(1, "Doom"), searchResult(2, "DOOM")]]]) };

    const [resolved] = resolveEpicFreeGames([doom], answers);

    expect(resolved.igdbId).toBeNull();
  });

  it("sin resultados queda sin IGDB", () => {
    const unknown = freeGame("Un juego que IGDB no tiene");

    const [resolved] = resolveEpicFreeGames([unknown], NONE);

    expect(resolved.igdbId).toBeNull();
  });
});
