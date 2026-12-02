import { describe, expect, it } from "vitest";

import type { ImportRow } from "@/model/import/import-row";

import { STEAM } from "../../model/import/import-fixtures";
import { createFakeConnections, createFakeSteam, setup, USER_ID } from "./fakes";

const STEAM_ID = "76561197960287930";

function steamRow(appId: string, title: string): ImportRow {
  return {
    source: "steam",
    sourceKey: appId,
    title,
    altTitles: [],
    year: null,
    storeName: "Steam",
    storeGameId: appId,
    playtimeMinutes: 0,
    ignStatuses: [],
    ignScore: null,
    hltbMainHours: null,
    steamAppId: appId,
  };
}

const ROWS = [steamRow("367520", "Hollow Knight")];
// El falso de la 04 tipa la revisión abierta como siempre vacía; estas la arman con algo adentro.
const STEAM_PENDING = [{ source: "steam", itemCount: 1, lastReadAt: "2026-12-02T03:08:24.000Z" }] as never;
const IGN_PENDING = [{ source: "ign", itemCount: 3, lastReadAt: "2026-12-02T03:08:24.000Z" }] as never;

describe("la carga inicial al traer la cuenta de Steam", () => {
  it("Reconectar una cuenta ya importada", async () => {
    // Todo lo de la cuenta ya está confirmado: la revisión abierta no tiene nada de Steam.
    const { service, connections, importRepo } = setup({ steam: createFakeSteam(ROWS) });
    importRepo.summarizeSources.mockResolvedValue([]);

    await service.connectSteam(USER_ID, STEAM_ID);

    expect(connections.markInitialLoad).toHaveBeenCalledWith(USER_ID, STEAM.id);
  });

  it("Importación pendiente", async () => {
    const { service, connections, importRepo } = setup({ steam: createFakeSteam(ROWS) });
    importRepo.summarizeSources.mockResolvedValue(STEAM_PENDING);

    await service.connectSteam(USER_ID, STEAM_ID);

    expect(connections.markInitialLoad).not.toHaveBeenCalled();
  });

  it("«Traer de nuevo» sin nada para revisar también la deja hecha", async () => {
    const connections = createFakeConnections({ storeId: STEAM.id, accountId: STEAM_ID, lastSyncedAt: null });
    const { service, importRepo } = setup({ steam: createFakeSteam(ROWS), connections });
    importRepo.summarizeSources.mockResolvedValue(IGN_PENDING);

    await service.refreshSteam(USER_ID);

    expect(connections.markInitialLoad).toHaveBeenCalledWith(USER_ID, STEAM.id);
  });
});
