import { describe, expect, it } from "vitest";

import { createCatalogService, EMPTY_ENTRY_INPUT, type ManualGameInput } from "@/service/game/catalog-service";

import {
  clock,
  createFakeGameRepo,
  createFakeIgdb,
  fakeStoreResolver,
  igdbData,
  statusService,
  TODAY,
  USER_ID,
} from "./fakes";

function buildService() {
  const igdb = createFakeIgdb([], new Map([[1, igdbData(1, "Outer Wilds")]]));
  const gameRepo = createFakeGameRepo();
  const service = createCatalogService({ igdb, gameRepo, statusService, storeResolver: fakeStoreResolver(), clock });
  return { service, gameRepo };
}

const MANUAL: ManualGameInput = {
  title: "Cartas del Faro",
  year: null,
  estimatedHours: null,
  coverUrl: null,
  pageUrl: null,
  ...EMPTY_ENTRY_INPUT,
};

describe("nota al agregar", () => {
  it("Agregar con nota", async () => {
    const { service, gameRepo } = buildService();

    await service.addFromIgdb(USER_ID, 1, { ...EMPTY_ENTRY_INPUT, note: "Me lo recomendó Martín" });

    expect(gameRepo.addIgdbGame).toHaveBeenCalledWith(USER_ID, igdbData(1, "Outer Wilds"), {
      statusId: "backlog",
      statusSince: TODAY,
      copies: [],
      score: null,
      note: "Me lo recomendó Martín",
    });
  });

  it("Agregar sin nota", async () => {
    const { service, gameRepo } = buildService();

    await service.addFromIgdb(USER_ID, 1, { ...EMPTY_ENTRY_INPUT, note: null });

    expect(gameRepo.addIgdbGame.mock.calls[0][2]).not.toHaveProperty("note");
  });

  it("una nota con solo espacios es «sin nota»", async () => {
    const { service, gameRepo } = buildService();

    await service.addManual(USER_ID, { ...MANUAL, note: "   " });

    expect(gameRepo.addManualGame.mock.calls[0][2]).not.toHaveProperty("note");
  });

  it("a mano también guarda la nota, sin los espacios de los bordes", async () => {
    const { service, gameRepo } = buildService();

    await service.addManual(USER_ID, { ...MANUAL, note: "  Me lo recomendó Martín " });

    expect(gameRepo.addManualGame.mock.calls[0][2]).toMatchObject({ note: "Me lo recomendó Martín" });
  });
});
