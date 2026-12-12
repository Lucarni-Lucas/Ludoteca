import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { planGameStatusChange } from "@/model/game/game-status";
import { DEFAULT_REASONS } from "@/model/status/reason";
import type { Status } from "@/model/status/status";
import { createJournalRepository, type JournalRepository } from "@/persistence/repository/journal/journal-repository";
import { createReasonRepository, type ReasonRepository } from "@/persistence/repository/status/reason-repository";
import { journalEntryReason } from "@/persistence/sql/journal/journal-entry-reason";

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

  /** Anota el último cambio de estado con esos motivos de fábrica (`bored`, `technical`…) y la nota. */
  async function annotate(userId: string, gameId: string, note: string | null, reasonKeys: readonly string[] = ["bored"]): Promise<void> {
    await reasons.insertDefaults(userId, DEFAULT_REASONS);
    const own = await reasons.listByUser(userId);
    const last = await journal.findLastStatusChange(userId, gameId);
    const reasonIds = reasonKeys.map((key) => own.find((reason) => reason.systemKey === key)?.id ?? "");
    await journal.annotateAbandon(userId, last?.id ?? "", { reasonIds, note });
  }

  async function lastChangeId(gameId: string): Promise<string> {
    return (await journal.findLastStatusChange(USER_A, gameId))?.id ?? "";
  }

  it("Tarjeta con motivo", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, "Demasiado largo", ["bored", "technical"]);

    const [listed] = await repositories.games.listLibrary(USER_A);
    const found = await repositories.games.findById(USER_A, gameId);

    // Solo los motivos: la nota y las horas quedan en el diario.
    const expected = {
      reasons: [
        { name: "Me aburrió", systemKey: "bored" },
        { name: "Problemas técnicos", systemKey: "technical" },
      ],
    };
    expect(listed.abandonment).toEqual(expected);
    expect(found?.abandonment).toEqual(expected);
  });

  it("Abandono sin motivos", async () => {
    const withNote = await abandonGta();
    await annotate(USER_A, withNote, "Lo retomo en vacaciones", []);

    const found = await repositories.games.findById(USER_A, withNote);

    expect(found).not.toHaveProperty("abandonment");
  });

  it("uno sin nada anotado no trae nada", async () => {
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
    await annotate(USER_A, gameId, "La primera vez", ["bored"]);
    await moveTo(USER_A, statusesA, gameId, "Jugando");
    await moveTo(USER_A, statusesA, gameId, "Abandonado");
    await annotate(USER_A, gameId, null, ["technical"]);

    const [listed] = await repositories.games.listLibrary(USER_A);

    expect(listed.abandonment?.reasons.map(({ name }) => name)).toEqual(["Problemas técnicos"]);
  });

  it("Borrar un abandono con motivo", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, null, ["bored"]);

    await journal.removeEntry(USER_A, await lastChangeId(gameId));

    const found = await repositories.games.findById(USER_A, gameId);
    expect(found).not.toHaveProperty("abandonment");
    expect(found?.status.name).toBe("Abandonado");
    expect(await database.db.select().from(journalEntryReason)).toEqual([]);
  });

  it("borrar el abandono actual no trae de vuelta los motivos de uno más viejo", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, null, ["bored"]);
    await moveTo(USER_A, statusesA, gameId, "Jugando");
    await moveTo(USER_A, statusesA, gameId, "Abandonado");
    await annotate(USER_A, gameId, null, ["technical"]);

    await journal.removeEntry(USER_A, await lastChangeId(gameId));

    const found = await repositories.games.findById(USER_A, gameId);
    expect(found).not.toHaveProperty("abandonment");
  });

  it("borrar un abandono viejo no le saca el «i» al actual", async () => {
    const gameId = await abandonGta();
    await annotate(USER_A, gameId, null, ["bored"]);
    const oldAbandon = await lastChangeId(gameId);
    await moveTo(USER_A, statusesA, gameId, "Jugando");
    await moveTo(USER_A, statusesA, gameId, "Abandonado");
    await annotate(USER_A, gameId, null, ["technical"]);

    await journal.removeEntry(USER_A, oldAbandon);

    const found = await repositories.games.findById(USER_A, gameId);
    expect(found?.abandonment?.reasons.map(({ name }) => name)).toEqual(["Problemas técnicos"]);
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
