import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readIgnExport } from "@/adapter/ign/ign-adapter";
import { readPlayniteExport } from "@/adapter/playnite/playnite-adapter";
import { toImportRow, toSteamOwnedGame } from "@/adapter/steam/steam-mapper";
import type { OwnedGameDto } from "@/adapter/steam/dto/steam-dto";
import { createCopyRepository } from "@/persistence/repository/copy/copy-repository";
import { createImportRepository } from "@/persistence/repository/import/import-repository";
import { createSteamSyncWriter } from "@/persistence/repository/store/steam-sync-writer";
import { createStoreConnectionRepository } from "@/persistence/repository/store/store-connection-repository";
import { copy } from "@/persistence/sql/copy/copy";
import { importItem } from "@/persistence/sql/import/import-item";
import { createStoreResolver } from "@/service/copy/store-resolver";
import { createImportService, type ImportService } from "@/service/import/import-service";
import { createStatusService } from "@/service/status/status-service";
import { createSteamSyncService, type SteamSyncService } from "@/service/store/steam-sync-service";
import { createStoreService, type StoreService } from "@/service/store/store-service";
import { createClock } from "@/shared/clock";

import { createFakeIgdb, matchedGame } from "../../../service/import/fakes";
import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, steamOf } from "../game/game-fixtures";
import { USER_A } from "../users";
import { newItem } from "../import/import-fixtures";

const FIRST_ACCOUNT = "76561197960287930";
const SECOND_ACCOUNT = "76561197960287931";
const CELESTE: OwnedGameDto = { appid: 504230, name: "Celeste", playtime_forever: 600 };
const HADES: OwnedGameDto = { appid: 1145360, name: "Hades", playtime_forever: 900 };
const ACCOUNTS: Readonly<Record<string, readonly OwnedGameDto[]>> = { [FIRST_ACCOUNT]: [CELESTE], [SECOND_ACCOUNT]: [HADES] };

describe("desconectar y cambiar de cuenta de Steam", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let imports: ImportService;
  let stores: StoreService;
  let sync: SteamSyncService;
  let steamId: string;
  const listOwnedGames = vi.fn(async (steamId: string) => (ACCOUNTS[steamId] ?? []).map(toSteamOwnedGame));

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    steamId = (await steamOf(repositories, USER_A)).id;
    const statusService = createStatusService({ statusRepo: repositories.statuses });
    const igdb = createFakeIgdb({ externalIds: new Map([["steam:504230", 26226]]), games: new Map([[26226, matchedGame(26226, "Celeste")]]) });
    const clock = createClock(() => new Date("2026-11-30T15:00:00.000Z"));
    const connections = createStoreConnectionRepository(database.db);
    const writer = createSteamSyncWriter(database.db);

    imports = createImportService({
      importRepo: createImportRepository(database.db),
      fileReaders: [readIgnExport, readPlayniteExport],
      igdb,
      steam: {
        isConfigured: () => true,
        resolveVanity: async () => FIRST_ACCOUNT,
        getOwnedGames: async (id: string) => (ACCOUNTS[id] ?? []).map(toImportRow),
      },
      connections,
      stores: repositories.stores,
      storeResolver: createStoreResolver(repositories.stores),
      statusService,
      clock,
    });
    stores = createStoreService({ stores: repositories.stores, copies: createCopyRepository(database.db), connections, syncWriter: writer, imports: createImportRepository(database.db), clock });
    sync = createSteamSyncService({ connections, writer, stores: repositories.stores, steam: { listOwnedGames }, igdb, statusService, clock });

    // Celeste ya está en la biblioteca: la importación de la primera cuenta solo le suma la copia de Steam.
    await repositories.games.addIgdbGame(USER_A, igdbData(26226, "Celeste"), entry(await seedStatuses(repositories, USER_A)));
    await imports.connectSteam(USER_A, FIRST_ACCOUNT);
    await imports.advanceMatching(USER_A);
    await imports.confirm(USER_A);
    listOwnedGames.mockClear();
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("Desconectar", async () => {
    // Una compra nueva traída con «Traer de nuevo», todavía sin confirmar.
    const hades = newItem("1145360", { source: "steam", title: "Hades", storeId: steamId, storeGameId: "1145360", ignStatuses: [] });
    await createImportRepository(database.db).upsertItems(USER_A, [hades]);

    await stores.disconnectSteam(USER_A);

    const view = await stores.getStoresView(USER_A);
    expect(view.steam).toBeNull();
    expect(view.overview.loaded.map((card) => card.store.name)).toEqual(["Steam"]);
    const copies = await database.db.select().from(copy).where(eq(copy.userId, USER_A));
    expect(copies).toEqual([expect.objectContaining({ storeGameId: "504230", playtimeMinutes: 600 })]);
    const openSteam = await database.db.select().from(importItem).where(eq(importItem.userId, USER_A));
    expect(openSteam.filter((item) => item.confirmedAt === null)).toEqual([]);
  });

  it("Cambiar de cuenta", async () => {
    await stores.disconnectSteam(USER_A);
    await imports.connectSteam(USER_A, SECOND_ACCOUNT);

    const result = await sync.syncUser(USER_A);

    expect(listOwnedGames).toHaveBeenCalledWith(SECOND_ACCOUNT);
    expect(result).toEqual({ kind: "synced", newGames: [], newCopies: [] });
    const overview = await imports.getOverview(USER_A);
    expect(overview.steam.accountId).toBe(SECOND_ACCOUNT);
    expect(overview.sources).toEqual([expect.objectContaining({ source: "steam", itemCount: 1 })]);
    const view = await stores.getStoresView(USER_A);
    expect(view.steam).toMatchObject({ pendingImport: true, missing: [] });
  });
});
