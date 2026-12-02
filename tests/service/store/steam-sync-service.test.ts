import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSteamSyncService, type SteamSyncServiceDependencies } from "@/service/store/steam-sync-service";

import {
  ACCOUNT,
  createFakeSteamAccount,
  createFakeSyncConnections,
  createFakeSyncIgdb,
  createFakeWriter,
  FakeProviderError,
  fakeStatusService,
  fakeStores,
  FIXED_CLOCK,
  matched,
  owned,
  STEAM,
  syncConnection,
  TODAY,
} from "./fakes";

const USER = "user-a";
const CELESTE_APP = "504230";

function service(overrides: Partial<SteamSyncServiceDependencies> = {}) {
  const deps = {
    connections: createFakeSyncConnections({ [USER]: syncConnection() }),
    writer: createFakeWriter(),
    stores: fakeStores(),
    steam: createFakeSteamAccount([]),
    igdb: createFakeSyncIgdb(),
    statusService: fakeStatusService(),
    clock: FIXED_CLOCK,
    ...overrides,
  };
  return { deps, sync: createSteamSyncService(deps) };
}

describe("syncUser", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("Steam caído", async () => {
    const { deps, sync } = service({ steam: createFakeSteamAccount(new FakeProviderError("STEAM_UNAVAILABLE")) });

    const result = await sync.syncUser(USER);

    expect(result).toEqual({ kind: "failed", failure: "unavailable" });
    expect(deps.writer.applySteamSync).not.toHaveBeenCalled();
    expect(deps.connections.markSyncFailed).toHaveBeenCalledWith(USER, STEAM.id, "unavailable");
  });

  it("un timeout de Steam también es una falla que no escribe nada", async () => {
    const { deps, sync } = service({ steam: createFakeSteamAccount(new FakeProviderError("STEAM_TIMEOUT")) });

    const result = await sync.syncUser(USER);

    expect(result).toEqual({ kind: "failed", failure: "unavailable" });
    expect(deps.writer.loadSyncState).not.toHaveBeenCalled();
  });

  it("guarda el perfil privado como su propia falla", async () => {
    const { deps, sync } = service({ steam: createFakeSteamAccount(new FakeProviderError("STEAM_GAMES_PRIVATE")) });

    const result = await sync.syncUser(USER);

    expect(result).toEqual({ kind: "failed", failure: "private" });
    expect(deps.connections.markSyncFailed).toHaveBeenCalledWith(USER, STEAM.id, "private");
  });

  it("propaga un error que no es de Steam", async () => {
    const { deps, sync } = service({ steam: createFakeSteamAccount(new FakeProviderError("DATABASE_UNAVAILABLE")) });

    const request = sync.syncUser(USER);

    await expect(request).rejects.toMatchObject({ code: "DATABASE_UNAVAILABLE" });
    expect(deps.connections.markSyncFailed).not.toHaveBeenCalled();
  });

  it("Compra nueva sin jugar", async () => {
    const writer = createFakeWriter();
    const { sync } = service({
      writer,
      steam: createFakeSteamAccount([owned(CELESTE_APP, "Celeste")]),
      igdb: createFakeSyncIgdb({ byAppId: new Map([[CELESTE_APP, 26226]]), games: new Map([[26226, matched(26226, "Celeste")]]) }),
    });

    const result = await sync.syncUser(USER);

    expect(result).toEqual({ kind: "synced", newGames: ["Celeste"], newCopies: [] });
    const [, , , added] = writer.applySteamSync.mock.calls[0];
    expect(added.games).toEqual([expect.objectContaining({ appId: CELESTE_APP, statusId: "id-backlog", statusSince: TODAY })]);
  });

  it("busca por título lo que no cruzó por appid, y solo cruza un resultado igual", async () => {
    const igdb = createFakeSyncIgdb({
      byTitle: new Map([["Celeste", [{ igdbId: 26226, baseIgdbId: 26226, title: "Celeste", year: 2018, coverUrl: null }]]]),
      games: new Map([[26226, matched(26226, "Celeste")]]),
    });
    const { sync } = service({ steam: createFakeSteamAccount([owned(CELESTE_APP, "Celeste"), owned("1", "Sin Ficha")]), igdb });

    const result = await sync.syncUser(USER);

    expect(igdb.searchMany).toHaveBeenCalledWith(["Celeste", "Sin Ficha"]);
    expect(result).toEqual({ kind: "synced", newGames: ["Celeste", "Sin Ficha"], newCopies: [] });
  });

  it("si IGDB falla, guarda las horas y deja los juegos nuevos sin historia para la próxima", async () => {
    const writer = createFakeWriter();
    const { sync } = service({
      writer,
      steam: createFakeSteamAccount([owned(CELESTE_APP, "Celeste")]),
      igdb: createFakeSyncIgdb({ failure: new FakeProviderError("IGDB_UNAVAILABLE") }),
    });

    const result = await sync.syncUser(USER);

    expect(result).toEqual({ kind: "synced", newGames: [], newCopies: [] });
    const [, , , added] = writer.applySteamSync.mock.calls[0];
    expect(added).toMatchObject({ games: [], historyAppIds: [] });
  });

  it("sin la carga inicial no pregunta nada a IGDB", async () => {
    const igdb = createFakeSyncIgdb();
    const { sync } = service({
      connections: createFakeSyncConnections({ [USER]: syncConnection({ initialLoadAt: null }) }),
      steam: createFakeSteamAccount([owned(CELESTE_APP, "Celeste")]),
      igdb,
    });

    const result = await sync.syncUser(USER);

    expect(result).toEqual({ kind: "synced", newGames: [], newCopies: [] });
    expect(igdb.findByExternalIds).not.toHaveBeenCalled();
  });

  it("pide la cuenta conectada", async () => {
    const steam = createFakeSteamAccount([]);
    const { sync } = service({ steam });

    await sync.syncUser(USER);

    expect(steam.listOwnedGames).toHaveBeenCalledWith(ACCOUNT);
  });

  it("da SteamNotConnectedError sin cuenta conectada", async () => {
    const { sync } = service({ connections: createFakeSyncConnections({}) });

    const request = sync.syncUser(USER);

    await expect(request).rejects.toMatchObject({ code: "STEAM_NOT_CONNECTED" });
  });
});

describe("syncAll", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sincroniza la primera y la tercera cuenta aunque la segunda falle", async () => {
    const connections = createFakeSyncConnections({ a: syncConnection(), b: syncConnection(), c: syncConnection() });
    const writer = createFakeWriter({}, ["b"]);
    const { sync } = service({ connections, writer });

    const summary = await sync.syncAll();

    expect(summary).toEqual({ synced: 2, failed: 1 });
    expect(writer.applySteamSync.mock.calls.map(([userId]) => userId)).toEqual(["a", "c"]);
  });

  it("cuenta como fallida una cuenta con Steam caído", async () => {
    const connections = createFakeSyncConnections({ a: syncConnection() });
    const { sync } = service({ connections, steam: createFakeSteamAccount(new FakeProviderError("STEAM_UNAVAILABLE")) });

    const summary = await sync.syncAll();

    expect(summary).toEqual({ synced: 0, failed: 1 });
  });
});
