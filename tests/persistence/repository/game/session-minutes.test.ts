import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { playedHours } from "@/model/game/library-game";
import type { Status } from "@/model/status/status";
import { createJournalRepository, type JournalRepository } from "@/persistence/repository/journal/journal-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, TODAY } from "./game-fixtures";

function session(durationMinutes: number | null, note: string | null = null) {
  return { occurredOn: TODAY, durationMinutes, note };
}

describe("suma de las sesiones del diario en la biblioteca", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let journal: JournalRepository;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    journal = createJournalRepository(database.db);
    statusesA = await seedStatuses(repositories, USER_A);
    statusesB = await seedStatuses(repositories, USER_B);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function addGame(userId: string, statuses: readonly Status[], igdbId: number, title: string): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(igdbId, title), entry(statuses));
    return gameId;
  }

  it("Las notas no suman horas: listLibrary trae solo la suma de lo anotado con tiempo", async () => {
    const gameId = await addGame(USER_A, statusesA, 413150, "Stardew Valley");
    await journal.addLog(USER_A, gameId, session(130));
    await journal.addLog(USER_A, gameId, session(185));

    await journal.addLog(USER_A, gameId, session(null, "Me casé con Abigail"));

    const [game] = await repositories.games.listLibrary(USER_A);
    expect(game.sessionMinutes).toBe(315);
    expect(playedHours(game)).toBe(5.25);
  });

  it("findById también trae la suma", async () => {
    const gameId = await addGame(USER_A, statusesA, 413150, "Stardew Valley");
    await journal.addLog(USER_A, gameId, session(45));

    const game = await repositories.games.findById(USER_A, gameId);

    expect(game?.sessionMinutes).toBe(45);
  });

  it("omite el campo en un juego sin sesiones", async () => {
    const gameId = await addGame(USER_A, statusesA, 1, "Hades");
    await journal.addLog(USER_A, gameId, session(null, "Solo una nota"));

    const [listed] = await repositories.games.listLibrary(USER_A);
    const found = await repositories.games.findById(USER_A, gameId);

    expect(listed).not.toHaveProperty("sessionMinutes");
    expect(found).not.toHaveProperty("sessionMinutes");
  });

  it("separa la suma de cada juego", async () => {
    const stardew = await addGame(USER_A, statusesA, 413150, "Stardew Valley");
    const celeste = await addGame(USER_A, statusesA, 504230, "Celeste");
    await journal.addLog(USER_A, stardew, session(60));
    await journal.addLog(USER_A, celeste, session(180));

    const games = await repositories.games.listLibrary(USER_A);

    const byTitle = Object.fromEntries(games.map((game) => [game.title, game.sessionMinutes]));
    expect(byTitle).toEqual({ "Stardew Valley": 60, Celeste: 180 });
  });

  it("el usuario A no ve nada del B", async () => {
    const gameOfA = await addGame(USER_A, statusesA, 413150, "Stardew Valley");
    const gameOfB = await addGame(USER_B, statusesB, 413150, "Stardew Valley");
    await journal.addLog(USER_B, gameOfB, session(600));
    await journal.addLog(USER_A, gameOfA, session(30));

    const [listed] = await repositories.games.listLibrary(USER_A);
    const foreign = await repositories.games.findById(USER_A, gameOfB);

    expect(listed.sessionMinutes).toBe(30);
    expect(foreign).toBeNull();
  });
});
