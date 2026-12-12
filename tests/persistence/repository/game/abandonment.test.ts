import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { planGameStatusChange } from "@/model/game/game-status";
import { DEFAULT_REASONS } from "@/model/status/reason";
import type { Status } from "@/model/status/status";
import { createJournalRepository, type JournalRepository } from "@/persistence/repository/journal/journal-repository";
import { createReasonRepository, type ReasonRepository } from "@/persistence/repository/status/reason-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, statusNamed, TODAY } from "./game-fixtures";

describe("el abandono en la biblioteca", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let journal: JournalRepository;
  let reasons: ReasonRepository;
  let statusesA: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    journal = createJournalRepository(database.db);
    reasons = createReasonRepository(database.db);
    statusesA = await seedStatuses(repositories, USER_A);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function moveTo(userId: string, statuses: readonly Status[], gameId: string, name: string): Promise<void> {
    const game = await repositories.games.findById(userId, gameId);
    await repositories.games.applyStatusChange(userId, gameId, planGameStatusChange(game!, statusNamed(statuses, name), TODAY).plan);
  }

  async function abandonGta(userId = USER_A, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(17, "Grand Theft Auto V"), {
      ...entry(statuses, "Jugando"),
      playedMinutes: 840,
    });
    await moveTo(userId, statuses, gameId, "Abandonado");
    return gameId;
  }

  async function annotate(userId: string, gameId: string, note: string | null, withReason = true): Promise<void> {
    await reasons.insertDefaults(userId, DEFAULT_REASONS);
    const [bored] = await reasons.listByUser(userId);
    const last = await journal.findLastStatusChange(userId, gameId);
    await journal.annotateAbandon(userId, last?.id ?? "", { reasonIds: withReason ? [bored.id] : [], note });
  }

  it("un juego en «Abandonado» con motivo trae sus motivos, horas y nota", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, "Demasiado largo");

    const [listed] = await repositories.games.listLibrary(USER_A);
    const found = await repositories.games.findById(USER_A, gameId);

    const expected = { reasons: [{ name: "Me aburrió", systemKey: "bored" }], playedMinutes: 840, note: "Demasiado largo" };
    expect(listed.abandonment).toEqual(expected);
    expect(found?.abandonment).toEqual(expected);
  });

  it("con solo una nota también lo trae", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, "Lo retomo en vacaciones", false);

    const [listed] = await repositories.games.listLibrary(USER_A);

    expect(listed.abandonment).toEqual({ reasons: [], playedMinutes: 840, note: "Lo retomo en vacaciones" });
  });

  it("uno sin motivo ni nota no trae nada", async () => {
    await abandonGta();

    const [listed] = await repositories.games.listLibrary(USER_A);

    expect(listed).not.toHaveProperty("abandonment");
  });

  it("uno que salió de «Abandonado» no trae nada", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, "Demasiado largo");

    await moveTo(USER_A, statusesA, gameId, "Jugando");

    const [listed] = await repositories.games.listLibrary(USER_A);
    expect(listed).not.toHaveProperty("abandonment");
  });

  it("si volvió a «Abandonado» trae lo del último paso", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, "La primera vez");
    await moveTo(USER_A, statusesA, gameId, "Jugando");
    await moveTo(USER_A, statusesA, gameId, "Abandonado");
    await annotate(USER_A, gameId, "La segunda vez", false);

    const [listed] = await repositories.games.listLibrary(USER_A);

    expect(listed.abandonment?.note).toBe("La segunda vez");
  });

  it("el usuario A no ve nada del B", async () => {
    const statusesB = await seedStatuses(repositories, USER_B);
    const gameOfB = await abandonGta(USER_B, statusesB);
    await annotate(USER_B, gameOfB, "Del B");
    await abandonGta();

    const [listed] = await repositories.games.listLibrary(USER_A);

    expect(listed).not.toHaveProperty("abandonment");
    expect(await repositories.games.findById(USER_A, gameOfB)).toBeNull();
  });
});
