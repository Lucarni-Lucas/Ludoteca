import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createStoreConnectionRepository,
  type StoreConnectionRepository,
} from "@/persistence/repository/store/store-connection-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, type Repositories, steamOf } from "../game/game-fixtures";
import { USER_A, USER_B } from "../users";

const STEAM_ID = "76561197960287930";
const OTHER_STEAM_ID = "76561198000000001";

describe("la conexión de Steam para la sincronización", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let connections: StoreConnectionRepository;
  let steamId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    connections = createStoreConnectionRepository(database.db);
    steamId = (await steamOf(repositories, USER_A)).id;
    await connections.save(USER_A, { storeId: steamId, accountId: STEAM_ID });
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("una conexión recién hecha no tiene carga inicial, falla ni avisos vistos", async () => {
    const connection = await connections.findForSync(USER_A, steamId);

    expect(connection).toEqual(
      expect.objectContaining({
        storeId: steamId,
        accountId: STEAM_ID,
        lastSyncedAt: null,
        initialLoadAt: null,
        lastSyncFailedAt: null,
        lastSyncFailure: null,
        noticeSeenAt: null,
      }),
    );
    expect(connection?.connectedAt).toEqual(expect.any(String));
  });

  it("guarda la falla y el «Entendido»", async () => {
    await connections.markSyncFailed(USER_A, steamId, "private");
    await connections.dismissNotice(USER_A, steamId);

    const connection = await connections.findForSync(USER_A, steamId);

    expect(connection).toEqual(expect.objectContaining({ lastSyncFailure: "private", lastSyncFailedAt: expect.any(String), noticeSeenAt: expect.any(String) }));
  });

  it("borra la conexión", async () => {
    await connections.remove(USER_A, steamId);

    const connection = await connections.findForSync(USER_A, steamId);

    expect(connection).toBeNull();
  });

  it("listForSync devuelve solo usuario, tienda y cuenta de todas las cuentas de Steam", async () => {
    await connections.save(USER_B, { storeId: steamId, accountId: OTHER_STEAM_ID });
    const gog = (await repositories.stores.listAvailable(USER_A)).find((store) => store.slug === "gog");
    await connections.save(USER_A, { storeId: gog?.id ?? "", accountId: "cuenta-gog" });

    const all = await connections.listForSync();

    expect(all.toSorted((a, b) => a.userId.localeCompare(b.userId))).toEqual([
      { userId: USER_A, storeId: steamId, accountId: STEAM_ID },
      { userId: USER_B, storeId: steamId, accountId: OTHER_STEAM_ID },
    ]);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    await connections.save(USER_B, { storeId: steamId, accountId: OTHER_STEAM_ID });

    await connections.markSyncFailed(USER_A, steamId, "unavailable");
    await connections.dismissNotice(USER_A, steamId);
    await connections.remove(USER_A, steamId);

    const connectionB = await connections.findForSync(USER_B, steamId);
    expect(connectionB).toEqual(
      expect.objectContaining({ accountId: OTHER_STEAM_ID, lastSyncFailure: null, lastSyncFailedAt: null, noticeSeenAt: null }),
    );
    expect(await connections.findForSync(USER_A, steamId)).toBeNull();
  });
});
