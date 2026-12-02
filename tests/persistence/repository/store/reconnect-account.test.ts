import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readIgnExport } from "@/adapter/ign/ign-adapter";
import { readPlayniteExport } from "@/adapter/playnite/playnite-adapter";
import type { OwnedGameDto } from "@/adapter/steam/dto/steam-dto";
import { toImportRow, toSteamOwnedGame } from "@/adapter/steam/steam-mapper";
import { createCopyRepository } from "@/persistence/repository/copy/copy-repository";
import { createImportRepository } from "@/persistence/repository/import/import-repository";
import { createSteamSyncWriter } from "@/persistence/repository/store/steam-sync-writer";
import { createStoreConnectionRepository } from "@/persistence/repository/store/store-connection-repository";
import { createStoreResolver } from "@/service/copy/store-resolver";
import { createImportService, type ImportService } from "@/service/import/import-service";
import { createStatusService } from "@/service/status/status-service";
import { createSteamSyncService, type SteamSyncService } from "@/service/store/steam-sync-service";
import { createStoreService, type StoreService } from "@/service/store/store-service";
import { createClock } from "@/shared/clock";

import { createFakeIgdb, matchedGame } from "../../../service/import/fakes";
import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses } from "../game/game-fixtures";
import { USER_A } from "../users";

const ACCOUNT = "76561197960287930";
const HADES: OwnedGameDto = { appid: 1145360, name: "Hades", playtime_forever: 900 };
const CELESTE: OwnedGameDto = { appid: 504230, name: "Celeste", playtime_forever: 0 };

describe("reconectar una cuenta de Steam ya importada", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let imports: ImportService;
  let stores: StoreService;
  let sync: SteamSyncService;
  // Lo que Steam informa de la cuenta: cambia cuando el usuario compra algo.
  let owned: readonly OwnedGameDto[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    owned = [HADES];
    const statusService = createStatusService({ statusRepo: repositories.statuses });
    const igdb = createFakeIgdb({
      externalIds: new Map([
        ["steam:1145360", 113112],
        ["steam:504230", 26226],
      ]),
      games: new Map([
        [113112, matchedGame(113112, "Hades")],
        [26226, matchedGame(26226, "Celeste")],
      ]),
    });
    const clock = createClock(() => new Date("2026-12-02T15:00:00.000Z"));
    const connections = createStoreConnectionRepository(database.db);
    const writer = createSteamSyncWriter(database.db);

    imports = createImportService({
      importRepo: createImportRepository(database.db),
      fileReaders: [readIgnExport, readPlayniteExport],
      igdb,
      steam: { isConfigured: () => true, resolveVanity: async () => ACCOUNT, getOwnedGames: async () => owned.map(toImportRow) },
      connections,
      stores: repositories.stores,
      storeResolver: createStoreResolver(repositories.stores),
      statusService,
      clock,
    });
    stores = createStoreService({ stores: repositories.stores, copies: createCopyRepository(database.db), connections, syncWriter: writer, imports: createImportRepository(database.db), clock });
    sync = createSteamSyncService({
      connections,
      writer,
      stores: repositories.stores,
      steam: { listOwnedGames: async () => owned.map(toSteamOwnedGame) },
      igdb,
      statusService,
      clock,
    });

    // La carga de la 04: Hades ya estaba en la biblioteca, así que la fila de Steam va directo a «Listos».
    await repositories.games.addIgdbGame(USER_A, igdbData(113112, "Hades"), entry(await seedStatuses(repositories, USER_A)));
    await imports.connectSteam(USER_A, ACCOUNT);
    await imports.advanceMatching(USER_A);
    await imports.confirm(USER_A);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("Reconectar una cuenta ya importada", async () => {
    await stores.disconnectSteam(USER_A);
    await imports.connectSteam(USER_A, ACCOUNT);
    owned = [HADES, CELESTE];

    const result = await sync.syncUser(USER_A);

    expect(result).toEqual({ kind: "synced", newGames: ["Celeste"], newCopies: [] });
    const view = await stores.getStoresView(USER_A);
    expect(view.steam).toMatchObject({ pendingImport: false });
  });
});
