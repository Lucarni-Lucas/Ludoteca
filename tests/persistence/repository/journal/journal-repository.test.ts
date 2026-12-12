import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GameNotFoundError } from "@/model/game/errors";
import { JournalEntryNotFoundError } from "@/model/journal/errors";
import type { JournalEntry, ValidLog } from "@/model/journal/journal-entry";
import { planGameRemoval } from "@/model/game/removal";
import type { Status } from "@/model/status/status";
import { createJournalRepository, type JournalRepository } from "@/persistence/repository/journal/journal-repository";
import { journalEntry } from "@/persistence/sql/journal/journal-entry";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, statusNamed, TODAY } from "../game/game-fixtures";
import { MISSING_ID, USER_A, USER_B } from "../users";

function logged(overrides: Partial<ValidLog> = {}): ValidLog {
  return { occurredOn: TODAY, durationMinutes: 130, note: "Me cuesta dejar de leer cada diálogo", ...overrides };
}

function withoutTimes(entries: readonly JournalEntry[]) {
  return entries.map(({ id: _id, createdAt: _createdAt, ...rest }) => rest);
}

describe("createJournalRepository", () => {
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

  async function addGame(userId = USER_A, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(1, "Disco Elysium"), entry(statuses));
    return gameId;
  }

  async function changeStatus(gameId: string, from: string, to: string, occurredOn = TODAY): Promise<void> {
    const toId = statusNamed(statusesA, to).id;
    const plan = { statusId: toId, statusSince: occurredOn, entry: { occurredOn, fromStatusId: statusNamed(statusesA, from).id, toStatusId: toId } };
    await repositories.games.applyStatusChange(USER_A, gameId, plan);
  }

  async function onlyEntryId(userId: string, gameId: string): Promise<string> {
    const [first] = await journal.listForGame(userId, gameId);
    return first.id;
  }

  it("una entrada anotada con tiempo y otra sin tiempo vuelven igual", async () => {
    const gameId = await addGame();

    await journal.addLog(USER_A, gameId, logged({ occurredOn: "2026-11-01" }));
    await journal.addLog(USER_A, gameId, logged({ occurredOn: "2026-11-02", durationMinutes: null, note: "Arranqué" }));

    const entries = await journal.listForGame(USER_A, gameId);
    expect(withoutTimes(entries)).toEqual([
      { kind: "log", occurredOn: "2026-11-02", durationMinutes: null, note: "Arranqué" },
      { kind: "log", occurredOn: "2026-11-01", durationMinutes: 130, note: "Me cuesta dejar de leer cada diálogo" },
    ]);
  });

  it("trae los cambios de estado con el nombre y el system_key del estado nuevo, ordenados con lo anotado", async () => {
    const gameId = await addGame();
    await changeStatus(gameId, "Backlog", "Jugando", "2026-11-01");
    await journal.addLog(USER_A, gameId, logged({ occurredOn: "2026-11-03" }));
    await journal.addLog(USER_A, gameId, logged({ occurredOn: "2026-11-01", durationMinutes: null, note: "Después del cambio" }));

    const entries = await journal.listForGame(USER_A, gameId);

    expect(withoutTimes(entries)).toEqual([
      { kind: "log", occurredOn: "2026-11-03", durationMinutes: 130, note: "Me cuesta dejar de leer cada diálogo" },
      { kind: "log", occurredOn: "2026-11-01", durationMinutes: null, note: "Después del cambio" },
      {
        kind: "status_change",
        occurredOn: "2026-11-01",
        status: { name: "Jugando", systemKey: "playing" },
        reasons: [],
        playedMinutes: null,
        note: null,
      },
    ]);
  });

  it("editar cambia lo anotado y conserva su momento de carga", async () => {
    const gameId = await addGame();
    await journal.addLog(USER_A, gameId, logged());
    const [before] = await journal.listForGame(USER_A, gameId);

    await journal.updateLog(USER_A, before.id, logged({ durationMinutes: 45, note: null }));

    const [after] = await journal.listForGame(USER_A, gameId);
    expect(after).toEqual({ ...before, durationMinutes: 45, note: null });
  });

  it("borrar saca lo anotado del diario", async () => {
    const gameId = await addGame();
    await journal.addLog(USER_A, gameId, logged());
    const entryId = await onlyEntryId(USER_A, gameId);

    await journal.removeEntry(USER_A, entryId);

    expect(await journal.listForGame(USER_A, gameId)).toEqual([]);
  });

  it("no edita un cambio de estado, y lo informa", async () => {
    const gameId = await addGame();
    await changeStatus(gameId, "Backlog", "Jugando");
    const changeId = await onlyEntryId(USER_A, gameId);

    const update = journal.updateLog(USER_A, changeId, logged());

    await expect(update).rejects.toThrow(JournalEntryNotFoundError);
    expect(await journal.listForGame(USER_A, gameId)).toHaveLength(1);
  });

  it("Borrar un cambio de estado", async () => {
    const gameId = await addGame();
    await changeStatus(gameId, "Backlog", "Quiero jugarlo", "2026-11-01");
    await changeStatus(gameId, "Quiero jugarlo", "Backlog", "2026-11-20");
    const wishlistChange = (await journal.listForGame(USER_A, gameId)).find((item) => item.occurredOn === "2026-11-01");

    await journal.removeEntry(USER_A, wishlistChange!.id);

    const entries = await journal.listForGame(USER_A, gameId);
    const game = await repositories.games.findById(USER_A, gameId);
    expect(entries.map((item) => item.kind === "status_change" && item.status.name)).toEqual(["Backlog"]);
    expect(game).toMatchObject({ status: { name: "Backlog" }, statusSince: "2026-11-20" });
  });

  it("editar o borrar algo que no existe lo informa", async () => {
    const missing = MISSING_ID;

    const update = journal.updateLog(USER_A, missing, logged());
    const remove = journal.removeEntry(USER_A, missing);

    await expect(update).rejects.toThrow(JournalEntryNotFoundError);
    await expect(remove).rejects.toThrow(JournalEntryNotFoundError);
  });

  it("quitar el juego borra su diario", async () => {
    const gameId = await addGame();
    await changeStatus(gameId, "Backlog", "Jugando");
    await journal.addLog(USER_A, gameId, logged());
    const game = await repositories.games.findById(USER_A, gameId);

    await repositories.games.removeFromLibrary(USER_A, planGameRemoval(game!));

    expect(await database.db.select().from(journalEntry)).toEqual([]);
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it("no ve el diario de un juego del B", async () => {
      const gameOfB = await addGame(USER_B, statusesB);
      await journal.addLog(USER_B, gameOfB, logged());

      const entries = await journal.listForGame(USER_A, gameOfB);

      expect(entries).toEqual([]);
    });

    it("no anota en un juego del B", async () => {
      const gameOfB = await addGame(USER_B, statusesB);

      const add = journal.addLog(USER_A, gameOfB, logged());

      await expect(add).rejects.toThrow(GameNotFoundError);
      expect(await journal.listForGame(USER_B, gameOfB)).toEqual([]);
    });

    it("no edita ni borra lo anotado por el B", async () => {
      const gameOfB = await addGame(USER_B, statusesB);
      await journal.addLog(USER_B, gameOfB, logged());
      const entryOfB = await onlyEntryId(USER_B, gameOfB);

      const update = journal.updateLog(USER_A, entryOfB, logged({ note: "Ajeno" }));
      const remove = journal.removeEntry(USER_A, entryOfB);

      await expect(update).rejects.toThrow(JournalEntryNotFoundError);
      await expect(remove).rejects.toThrow(JournalEntryNotFoundError);
      const [kept] = await journal.listForGame(USER_B, gameOfB);
      expect(kept).toMatchObject({ note: "Me cuesta dejar de leer cada diálogo" });
    });
  });
});
