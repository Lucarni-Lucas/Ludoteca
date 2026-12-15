import { describe, expect, it, vi } from "vitest";

import type { EpicPromotion } from "@/model/notification/epic-free";
import { createEpicFreeService } from "@/service/notification/epic-free-service";

import { matchedGame } from "../import/fakes";

const NOW = new Date("2026-12-11T17:30:00.000Z");
const clock = { now: () => NOW };

const SKULL: EpicPromotion = {
  offerId: "641526672f1141f68b0c0d2ae293e523",
  namespace: "d5241c76f178492ea1540fce45616757",
  itemIds: ["8341d7c7e4534db7848cc428aa4cbe5a"],
  imageNamespaces: ["0c05e0889c3e42a4be1d81077d6e653a", "d5241c76f178492ea1540fce45616757"],
  title: "Skull and Bones Deluxe Edition",
  offerType: "OTHERS",
  storeUrl: "https://store.epicgames.com/p/skull-and-bones--deluxe-edition",
  promotions: [{ startsAt: "2026-12-10T16:00:00.000Z", endsAt: "2026-12-17T16:00:00.000Z", paidPercentage: 0 }],
};

function fakeIgdb(overrides: Partial<{ byUid: Map<string, number>; titles: Map<string, { igdbId: number; baseIgdbId: number; title: string; year: number; coverUrl: null }[]> }> = {}) {
  return {
    findByExternalIds: vi.fn(async () => overrides.byUid ?? new Map<string, number>()),
    searchMany: vi.fn(async () => overrides.titles ?? new Map()),
    getGamesData: vi.fn(async (ids: readonly number[]) => new Map(ids.map((id) => [id, matchedGame(id, "Skull and Bones")]))),
  };
}

describe("createEpicFreeService", () => {
  it("pide a IGDB todos los IDs de una vez, sin repetir, y busca el título sin la edición", async () => {
    const igdb = fakeIgdb({ titles: new Map([["Skull and Bones", [{ igdbId: 136625, baseIgdbId: 136625, title: "Skull and Bones", year: 2024, coverUrl: null }]]]) });
    const service = createEpicFreeService({ epic: { listPromotions: async () => [SKULL] }, igdb, clock });

    const [resolved] = await service.resolveFreeGames();

    expect(igdb.findByExternalIds).toHaveBeenCalledWith("epic", [
      "d5241c76f178492ea1540fce45616757",
      "8341d7c7e4534db7848cc428aa4cbe5a",
      "641526672f1141f68b0c0d2ae293e523",
      "0c05e0889c3e42a4be1d81077d6e653a",
    ]);
    expect(igdb.searchMany).toHaveBeenCalledWith(["Skull and Bones"]);
    expect(resolved).toMatchObject({ title: "Skull and Bones Deluxe Edition", igdbId: 136625 });
  });

  it("cruza por el catálogo de las imágenes con su juego base", async () => {
    const igdb = fakeIgdb({ byUid: new Map([["0c05e0889c3e42a4be1d81077d6e653a", 136625]]) });
    const service = createEpicFreeService({ epic: { listPromotions: async () => [SKULL] }, igdb, clock });

    const [resolved] = await service.resolveFreeGames();

    expect(igdb.getGamesData).toHaveBeenCalledWith([136625]);
    expect(resolved.igdbId).toBe(136625);
  });

  it("sin gratis vigentes no le pide nada a IGDB", async () => {
    const igdb = fakeIgdb();
    const service = createEpicFreeService({ epic: { listPromotions: async () => [{ ...SKULL, promotions: [] }] }, igdb, clock });

    const free = await service.resolveFreeGames();

    expect(free).toEqual([]);
    expect(igdb.findByExternalIds).not.toHaveBeenCalled();
  });

  it("con Epic caído devuelve que no hay gratis y lo registra", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const service = createEpicFreeService({ epic: { listPromotions: async () => Promise.reject(new Error("caído")) }, igdb: fakeIgdb(), clock });

    const free = await service.resolveFreeGames();

    expect(free).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("con IGDB caído deja los gratis sin cruzar, para que crucen los juegos cargados a mano", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const igdb = { ...fakeIgdb(), findByExternalIds: vi.fn(async () => Promise.reject(new Error("caído"))) };
    const service = createEpicFreeService({ epic: { listPromotions: async () => [SKULL] }, igdb, clock });

    const [resolved] = await service.resolveFreeGames();

    expect(resolved).toMatchObject({ title: "Skull and Bones Deluxe Edition", igdbId: null });
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
