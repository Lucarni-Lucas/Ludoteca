import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { Status } from "@/model/status/status";
import { catalogGame } from "@/persistence/sql/game/catalog-game";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses } from "./game-fixtures";

describe("avisar si está repetido y nombres alternativos en el repositorio de juegos", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statusesA = await seedStatuses(repositories, USER_A);
    statusesB = await seedStatuses(repositories, USER_B);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function addIgdb(userId: string, igdbId: number, title: string, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(igdbId, title), entry(statuses));
    return gameId;
  }

  it("un juego con el aviso apagado vuelve con `warnDuplicate: false`", async () => {
    const gameId = await addIgdb(USER_A, 1, "Stardew Valley");

    await repositories.games.setDuplicateWarning(USER_A, [gameId], false);

    const [listed] = await repositories.games.listLibrary(USER_A);
    const found = await repositories.games.findById(USER_A, gameId);
    expect(listed.warnDuplicate).toBe(false);
    expect(found?.warnDuplicate).toBe(false);
  });

  it("volver a prenderlo deja el juego como los de siempre", async () => {
    const gameId = await addIgdb(USER_A, 1, "Stardew Valley");
    await repositories.games.setDuplicateWarning(USER_A, [gameId], false);

    await repositories.games.setDuplicateWarning(USER_A, [gameId], true);

    const found = await repositories.games.findById(USER_A, gameId);
    expect(found).not.toHaveProperty("warnDuplicate");
  });

  it("un juego con nombres alternativos vuelve con ellos", async () => {
    const gameId = await addIgdb(USER_A, 1020, "Grand Theft Auto V");
    await database.db
      .update(catalogGame)
      .set({ alternativeNames: ["GTA V", "GTA 5"] })
      .where(eq(catalogGame.igdbId, 1020));

    const found = await repositories.games.findById(USER_A, gameId);

    expect(found?.alternativeNames).toEqual(["GTA V", "GTA 5"]);
  });

  it("un juego sin cambios vuelve sin los campos nuevos", async () => {
    const gameId = await addIgdb(USER_A, 1, "Hades");
    await database.db.update(catalogGame).set({ alternativeNames: [] }).where(eq(catalogGame.igdbId, 1));

    const found = await repositories.games.findById(USER_A, gameId);

    expect(found).not.toHaveProperty("warnDuplicate");
    expect(found).not.toHaveProperty("alternativeNames");
  });

  it("apaga varios juegos a la vez", async () => {
    const ids = [await addIgdb(USER_A, 1, "Civilization VI"), await addIgdb(USER_A, 2, "Limbo")];

    await repositories.games.setDuplicateWarning(USER_A, ids, false);

    const library = await repositories.games.listLibrary(USER_A);
    expect(library.map(({ warnDuplicate }) => warnDuplicate)).toEqual([false, false]);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    const gameOfB = await addIgdb(USER_B, 1, "Stardew Valley", statusesB);

    await repositories.games.setDuplicateWarning(USER_A, [gameOfB], false);

    const libraryOfA = await repositories.games.listLibrary(USER_A);
    const gameOfBAfter = await repositories.games.findById(USER_B, gameOfB);
    expect(libraryOfA).toEqual([]);
    expect(gameOfBAfter).not.toHaveProperty("warnDuplicate");
  });
});
