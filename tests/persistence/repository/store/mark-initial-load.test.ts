import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createStoreConnectionRepository,
  type StoreConnectionRepository,
} from "@/persistence/repository/store/store-connection-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, steamOf } from "../game/game-fixtures";
import { USER_A, USER_B } from "../users";

describe("markInitialLoad", () => {
  let database: TestDatabase;
  let connections: StoreConnectionRepository;
  let steamId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    connections = createStoreConnectionRepository(database.db);
    steamId = (await steamOf(createRepositories(database), USER_A)).id;
    await connections.save(USER_A, { storeId: steamId, accountId: "76561197960287930" });
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("marca la carga inicial y no pisa una fecha que ya estaba", async () => {
    await connections.markInitialLoad(USER_A, steamId);
    const first = (await connections.findForSync(USER_A, steamId))?.initialLoadAt;

    await connections.markInitialLoad(USER_A, steamId);

    expect(first).toEqual(expect.any(String));
    expect((await connections.findForSync(USER_A, steamId))?.initialLoadAt).toBe(first);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    await connections.save(USER_B, { storeId: steamId, accountId: "76561197960287931" });

    await connections.markInitialLoad(USER_A, steamId);

    expect((await connections.findForSync(USER_B, steamId))?.initialLoadAt).toBeNull();
  });
});
