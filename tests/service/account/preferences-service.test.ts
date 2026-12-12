import { describe, expect, it, vi } from "vitest";

import type { UserSettings } from "@/model/account/settings";
import { createPreferencesService } from "@/service/account/settings-service";

const USER_ID = "usuario-de-la-sesion";

function createFakeRepository(initial: UserSettings | null = null) {
  let stored = initial;

  return {
    findByUser: vi.fn(async () => stored),
    saveShowScoreLabel: vi.fn(async (_userId: string, on: boolean) => {
      stored = { locale: stored?.locale ?? null, ...(on ? { showScoreLabel: true } : {}) };
    }),
  };
}

describe("createPreferencesService", () => {
  it("Usuario nuevo: sin fila de ajustes, la etiqueta del puntaje está apagada", async () => {
    const service = createPreferencesService({ settingsRepo: createFakeRepository() });

    const preferences = await service.getPreferences(USER_ID);

    expect(preferences).toEqual({ showScoreLabel: false });
  });

  it("prender y apagar la guarda en la cuenta", async () => {
    const settingsRepo = createFakeRepository({ locale: "es" });
    const service = createPreferencesService({ settingsRepo });

    await service.setShowScoreLabel(USER_ID, true);
    const on = await service.getPreferences(USER_ID);
    await service.setShowScoreLabel(USER_ID, false);
    const off = await service.getPreferences(USER_ID);

    expect([on, off]).toEqual([{ showScoreLabel: true }, { showScoreLabel: false }]);
    expect(settingsRepo.saveShowScoreLabel).toHaveBeenLastCalledWith(USER_ID, false);
  });
});
