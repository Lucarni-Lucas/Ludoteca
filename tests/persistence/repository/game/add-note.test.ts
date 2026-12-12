import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { Status } from "@/model/status/status";
import { createJournalRepository, type JournalRepository } from "@/persistence/repository/journal/journal-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A } from "../users";
import { createRepositories, entry, igdbData, MANUAL_DATA, type Repositories, seedStatuses, TODAY } from "./game-fixtures";

const NOTE = "Me lo recomendó Martín";

describe("nota al agregar un juego", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let journal: JournalRepository;
  let statuses: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    journal = createJournalRepository(database.db);
    statuses = await seedStatuses(repositories, USER_A);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("Agregar con nota", async () => {
    const values = { ...entry(statuses), note: NOTE };

    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(11737, "Outer Wilds"), values);

    const entries = await journal.listForGame(USER_A, gameId);
    expect(entries).toEqual([expect.objectContaining({ kind: "log", occurredOn: TODAY, durationMinutes: null, note: NOTE })]);
  });

  it("Agregar sin nota", async () => {
    const values = entry(statuses);

    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(11737, "Outer Wilds"), values);

    expect(await journal.listForGame(USER_A, gameId)).toEqual([]);
  });

  it("un juego cargado a mano también guarda la nota", async () => {
    const values = { ...entry(statuses), note: NOTE };

    const gameId = await repositories.games.addManualGame(USER_A, MANUAL_DATA, values);

    const [saved] = await journal.listForGame(USER_A, gameId);
    expect(saved).toMatchObject({ kind: "log", note: NOTE });
  });

  it("un juego que ya estaba no guarda la nota", async () => {
    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(11737, "Outer Wilds"), entry(statuses));

    const again = await repositories.games.addIgdbGame(USER_A, igdbData(11737, "Outer Wilds"), { ...entry(statuses), note: NOTE });

    expect(again).toEqual({ kind: "already_in_library", gameId });
    expect(await journal.listForGame(USER_A, gameId)).toEqual([]);
  });
});
