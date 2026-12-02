import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { markCopyLost } from "@/model/copy/copy";
import type { Status } from "@/model/status/status";
import { copy } from "@/persistence/sql/copy/copy";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, steamOf, TODAY } from "../game/game-fixtures";
import { USER_A, USER_B } from "../users";

describe("listStoreCopies", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statusesA: readonly Status[];
  let storeId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statusesA = await seedStatuses(repositories, USER_A);
    storeId = (await steamOf(repositories, USER_A)).id;
  });

  afterEach(async () => {
    await database.client.close();
  });

  const purchased = () => ({ storeId, kind: "purchased" as const, acquiredOn: null, familyOwner: null });

  async function addGame(userId: string, statuses: readonly Status[], igdbId: number, title: string): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(igdbId, title), entry(statuses));
    await repositories.copies.addCopy(userId, gameId, purchased());
    return gameId;
  }

  it("devuelve cada copia con su juego, si está oculto, si está vigente y si se importó", async () => {
    const hades = await addGame(USER_A, statusesA, 1, "Hades");
    const celeste = await addGame(USER_A, statusesA, 2, "Celeste");
    await repositories.games.setHidden(USER_A, [celeste], true);
    await database.db.update(copy).set({ origin: "import" }).where(eq(copy.libraryGameId, hades));
    const [celesteCopy] = (await repositories.games.findById(USER_A, celeste))?.copies ?? [];
    await repositories.copies.markLost(USER_A, celesteCopy.id, markCopyLost(TODAY, "sold"));

    const records = await repositories.copies.listStoreCopies(USER_A);

    expect(records.map(({ createdAt, ...rest }) => ({ ...rest, hasDate: createdAt.length > 0 }))).toEqual(
      expect.arrayContaining([
        { storeId, libraryGameId: hades, hidden: false, current: true, imported: true, hasDate: true },
        { storeId, libraryGameId: celeste, hidden: true, current: false, imported: false, hasDate: true },
      ]),
    );
    expect(records).toHaveLength(2);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    const statusesB = await seedStatuses(repositories, USER_B);
    await addGame(USER_B, statusesB, 1, "Hades");

    const records = await repositories.copies.listStoreCopies(USER_A);

    expect(records).toEqual([]);
  });
});
