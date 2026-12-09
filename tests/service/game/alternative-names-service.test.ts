import { afterEach, describe, expect, it, vi } from "vitest";

import { IgdbUnavailableError } from "@/adapter/igdb/errors";
import type { AlternativeNames } from "@/model/game/catalog";
import { ALTERNATIVE_NAMES_BATCH, createAlternativeNamesService } from "@/service/game/alternative-names-service";
import { logger } from "@/shared/logger";

import { USER_ID } from "./fakes";

function buildService(missing: readonly number[], found: readonly AlternativeNames[] | Error = []) {
  const alternativeNamesRepo = {
    listMissing: vi.fn(async () => missing),
    save: vi.fn(async () => undefined),
  };
  const igdb = {
    getAlternativeNames: vi.fn(async () => {
      if (found instanceof Error) {
        throw found;
      }

      return found;
    }),
  };
  return { service: createAlternativeNamesService({ alternativeNamesRepo, igdb }), alternativeNamesRepo, igdb };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fillMissing", () => {
  it("pide a IGDB solo lo que falta, hasta 500", async () => {
    const { service, alternativeNamesRepo, igdb } = buildService([1020, 1942]);

    await service.fillMissing(USER_ID);

    expect(alternativeNamesRepo.listMissing).toHaveBeenCalledWith(USER_ID, ALTERNATIVE_NAMES_BATCH);
    expect(igdb.getAlternativeNames).toHaveBeenCalledWith([1020, 1942]);
  });

  it("guarda lo que vino, con lo pedido para dejar la lista vacía en lo que no vino", async () => {
    const found = [{ igdbId: 1020, names: ["GTA V"] }];
    const { service, alternativeNamesRepo } = buildService([1020, 9999], found);

    await service.fillMissing(USER_ID);

    expect(alternativeNamesRepo.save).toHaveBeenCalledWith(USER_ID, [1020, 9999], found);
  });

  it("sin nada que falte no llama a IGDB", async () => {
    const { service, alternativeNamesRepo, igdb } = buildService([]);

    await service.fillMissing(USER_ID);

    expect(igdb.getAlternativeNames).not.toHaveBeenCalled();
    expect(alternativeNamesRepo.save).not.toHaveBeenCalled();
  });

  it("si IGDB falla no guarda nada y lo registra", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const { service, alternativeNamesRepo } = buildService([1020], new IgdbUnavailableError());

    await service.fillMissing(USER_ID);

    expect(alternativeNamesRepo.save).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      "No se pudieron completar los nombres alternativos",
      expect.objectContaining({ error: expect.any(IgdbUnavailableError) }),
    );
  });
});
