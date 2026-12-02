import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readIgnExport } from "@/adapter/ign/ign-adapter";
import { readPlayniteExport } from "@/adapter/playnite/playnite-adapter";
import { toImportRow } from "@/adapter/steam/steam-mapper";
import { createImportRepository } from "@/persistence/repository/import/import-repository";
import { createStoreConnectionRepository } from "@/persistence/repository/store/store-connection-repository";
import { copy } from "@/persistence/sql/copy/copy";
import { createStoreResolver } from "@/service/copy/store-resolver";
import { createImportService, type ImportService } from "@/service/import/import-service";
import { createStatusService } from "@/service/status/status-service";

import { createFakeIgdb, createFakeSteam, matchedGame, searchResult } from "../../../service/import/fakes";
import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, steamOf } from "../game/game-fixtures";
import { USER_A } from "../users";

const ACCOUNT = "76561197960287930";
const CELESTE_APP = 504230;
const CELESTE_IGDB = 26226;
const FORTNITE_IGDB = 1905;
const PLAYNITE_EXPORT = JSON.stringify({
  generator: { name: "Playnite Library Exporter", version: "1.0" },
  schemaVersion: 1,
  games: [{ name: "Fortnite", sourceName: "Epic", providerGameId: "Fortnite", playtimeSeconds: 7200, releaseDate: "2017-7-25" }],
});

function createService(database: TestDatabase, repositories: Repositories): ImportService {
  const steam = createFakeSteam([toImportRow({ appid: CELESTE_APP, name: "Celeste", playtime_forever: 600 })]);
  const igdb = createFakeIgdb({
    externalIds: new Map([[`steam:${CELESTE_APP}`, CELESTE_IGDB]]),
    titles: new Map([["Fortnite", [searchResult(FORTNITE_IGDB, "Fortnite", 2017)]]]),
    games: new Map([
      [CELESTE_IGDB, matchedGame(CELESTE_IGDB, "Celeste")],
      [FORTNITE_IGDB, matchedGame(FORTNITE_IGDB, "Fortnite")],
    ]),
  });

  return createImportService({
    importRepo: createImportRepository(database.db),
    fileReaders: [readIgnExport, readPlayniteExport],
    igdb,
    steam,
    connections: createStoreConnectionRepository(database.db),
    stores: repositories.stores,
    storeResolver: createStoreResolver(repositories.stores),
    statusService: createStatusService({ statusRepo: repositories.statuses }),
    clock: { today: () => "2026-11-30" },
  });
}

describe("la confirmación como carga inicial de Steam", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let service: ImportService;
  let steamId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    service = createService(database, repositories);
    steamId = (await steamOf(repositories, USER_A)).id;
    // Ya están en la biblioteca: cada fila solo les suma la copia y va directo a «Listos».
    const statuses = await seedStatuses(repositories, USER_A);
    await repositories.games.addIgdbGame(USER_A, igdbData(CELESTE_IGDB, "Celeste"), entry(statuses));
    await repositories.games.addIgdbGame(USER_A, igdbData(FORTNITE_IGDB, "Fortnite"), entry(statuses));
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function connection() {
    return createStoreConnectionRepository(database.db).findForSync(USER_A, steamId);
  }

  it("confirmar filas de Steam marca la carga inicial, la sincronización y la cuenta de las copias", async () => {
    await service.connectSteam(USER_A, ACCOUNT);
    await service.advanceMatching(USER_A);

    await service.confirm(USER_A);

    expect(await connection()).toEqual(expect.objectContaining({ initialLoadAt: expect.any(String), lastSyncedAt: expect.any(String) }));
    const copies = await database.db.select().from(copy).where(eq(copy.userId, USER_A));
    expect(copies).toEqual([expect.objectContaining({ storeGameId: String(CELESTE_APP), storeAccountId: ACCOUNT, origin: "import" })]);
  });

  it("confirmar solo filas de Playnite no toca la conexión de Steam", async () => {
    await createStoreConnectionRepository(database.db).save(USER_A, { storeId: steamId, accountId: ACCOUNT });
    await service.loadFile(USER_A, PLAYNITE_EXPORT);
    await service.advanceMatching(USER_A);

    await service.confirm(USER_A);

    expect(await connection()).toEqual(expect.objectContaining({ initialLoadAt: null, lastSyncedAt: null }));
    const copies = await database.db.select().from(copy).where(eq(copy.userId, USER_A));
    expect(copies).toEqual([expect.objectContaining({ storeGameId: "Fortnite", storeAccountId: null })]);
  });

  it("una segunda confirmación no cambia la carga inicial", async () => {
    await service.connectSteam(USER_A, ACCOUNT);
    await service.advanceMatching(USER_A);
    await service.confirm(USER_A);
    const first = await connection();

    await service.refreshSteam(USER_A);
    await service.confirm(USER_A);

    expect((await connection())?.initialLoadAt).toBe(first?.initialLoadAt);
  });
});
