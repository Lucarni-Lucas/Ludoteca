import { describe, expect, it, vi } from "vitest";

import { createDuplicateService } from "@/service/game/duplicate-service";

import { USER_ID } from "./fakes";

function buildService() {
  const gameRepo = { setDuplicateWarning: vi.fn(async () => undefined) };
  return { service: createDuplicateService({ gameRepo }), gameRepo };
}

describe("setWarning", () => {
  it("apaga el aviso de un juego", async () => {
    const { service, gameRepo } = buildService();

    await service.setWarning(USER_ID, ["civ"], false);

    expect(gameRepo.setDuplicateWarning).toHaveBeenCalledWith(USER_ID, ["civ"], false);
  });

  it("apaga el aviso de varios juegos a la vez", async () => {
    const { service, gameRepo } = buildService();

    await service.setWarning(USER_ID, ["civ", "limbo", "gta"], false);

    expect(gameRepo.setDuplicateWarning).toHaveBeenCalledWith(USER_ID, ["civ", "limbo", "gta"], false);
  });

  it("vuelve a prender el aviso de un juego", async () => {
    const { service, gameRepo } = buildService();

    await service.setWarning(USER_ID, ["stardew"], true);

    expect(gameRepo.setDuplicateWarning).toHaveBeenCalledWith(USER_ID, ["stardew"], true);
  });

  it("pasa el usuario de la sesión", async () => {
    const { service, gameRepo } = buildService();

    await service.setWarning("otro-usuario", ["civ"], false);

    expect(gameRepo.setDuplicateWarning).toHaveBeenCalledWith("otro-usuario", ["civ"], false);
  });
});
