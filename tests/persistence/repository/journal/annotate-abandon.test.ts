import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GameNotFoundError } from "@/model/game/errors";
import { planGameStatusChange } from "@/model/game/game-status";
import { JournalEntryNotFoundError, NotAbandonedError } from "@/model/journal/errors";
import { ReasonNotFoundError } from "@/model/status/errors";
import { DEFAULT_REASONS, type Reason } from "@/model/status/reason";
import type { Status } from "@/model/status/status";
import { createJournalRepository, type JournalRepository } from "@/persistence/repository/journal/journal-repository";
import { createReasonRepository, type ReasonRepository } from "@/persistence/repository/status/reason-repository";
import { createJournalService, type JournalService } from "@/service/journal/journal-service";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, statusNamed, TODAY } from "../game/game-fixtures";
import { USER_A, USER_B } from "../users";

const FOURTEEN_HOURS = 840;

describe("anotar al abandonar", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let journal: JournalRepository;
  let reasons: ReasonRepository;
  let service: JournalService;
  let statusesA: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    journal = createJournalRepository(database.db);
    reasons = createReasonRepository(database.db);
    service = createJournalService({ gameRepo: repositories.games, journalRepo: journal, reasonRepo: reasons, clock: { today: () => TODAY } });
    statusesA = await seedStatuses(repositories, USER_A);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function reasonsOf(userId: string): Promise<readonly Reason[]> {
    await reasons.insertDefaults(userId, DEFAULT_REASONS);
    return reasons.listByUser(userId);
  }

  /** Agrega GTA V con 14 h en «Jugando» y lo pasa a «Abandonado», como el diálogo de estado. */
  async function abandonGta(userId = USER_A, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(17, "Grand Theft Auto V"), {
      ...entry(statuses, "Jugando"),
      playedMinutes: FOURTEEN_HOURS,
    });
    const game = await repositories.games.findById(userId, gameId);
    const { plan } = planGameStatusChange(game!, statusNamed(statuses, "Abandonado"), TODAY);
    await repositories.games.applyStatusChange(userId, gameId, plan);
    return gameId;
  }

  it("Abandonar con motivo: el diario dice Abandonado, «Me aburrió» y 840 minutos", async () => {
    const gameId = await abandonGta();
    const [bored] = await reasonsOf(USER_A);

    await service.noteAbandon(USER_A, gameId, { reasonIds: [bored.id], note: "Demasiado largo" });

    const [change] = await journal.listForGame(USER_A, gameId);
    expect(change).toMatchObject({
      kind: "status_change",
      status: { name: "Abandonado", systemKey: "abandoned" },
      reasons: [{ name: "Me aburrió", systemKey: "bored" }],
      playedMinutes: FOURTEEN_HOURS,
      note: "Demasiado largo",
    });
  });

  it("guardar otra vez reemplaza los motivos", async () => {
    const gameId = await abandonGta();
    const [bored, tooHard] = await reasonsOf(USER_A);
    await service.noteAbandon(USER_A, gameId, { reasonIds: [bored.id], note: null });

    await service.noteAbandon(USER_A, gameId, { reasonIds: [tooHard.id], note: null });

    const [change] = await journal.listForGame(USER_A, gameId);
    expect(change).toMatchObject({ reasons: [{ name: "Muy difícil" }] });
  });

  it("un juego que ya salió de «Abandonado» da NotAbandonedError", async () => {
    const gameId = await abandonGta();
    const [bored] = await reasonsOf(USER_A);
    const game = await repositories.games.findById(USER_A, gameId);
    await repositories.games.applyStatusChange(USER_A, gameId, planGameStatusChange(game!, statusNamed(statusesA, "Jugando"), TODAY).plan);

    const note = service.noteAbandon(USER_A, gameId, { reasonIds: [bored.id], note: null });

    await expect(note).rejects.toThrow(NotAbandonedError);
  });

  it("un motivo quitado se rechaza", async () => {
    const gameId = await abandonGta();
    const [bored] = await reasonsOf(USER_A);
    await reasons.markRemoved(USER_A, bored.id);

    const note = service.noteAbandon(USER_A, gameId, { reasonIds: [bored.id], note: null });

    await expect(note).rejects.toThrow(ReasonNotFoundError);
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it("no anota en un juego del B ni usa sus motivos", async () => {
      const statusesB = await seedStatuses(repositories, USER_B);
      const gameOfB = await abandonGta(USER_B, statusesB);
      const gameOfA = await abandonGta();
      const [reasonOfB] = await reasonsOf(USER_B);

      const onGameOfB = service.noteAbandon(USER_A, gameOfB, { reasonIds: [], note: "Ajeno" });
      const withReasonOfB = service.noteAbandon(USER_A, gameOfA, { reasonIds: [reasonOfB.id], note: null });

      await expect(onGameOfB).rejects.toThrow(GameNotFoundError);
      await expect(withReasonOfB).rejects.toThrow(ReasonNotFoundError);
      const [changeOfB] = await journal.listForGame(USER_B, gameOfB);
      expect(changeOfB).toMatchObject({ note: null, reasons: [] });
    });

    it("el repositorio no anota sobre un cambio de estado del B", async () => {
      const statusesB = await seedStatuses(repositories, USER_B);
      const gameOfB = await abandonGta(USER_B, statusesB);
      const last = await journal.findLastStatusChange(USER_B, gameOfB);

      const annotate = journal.annotateAbandon(USER_A, last?.id ?? "", { reasonIds: [], note: "Ajeno" });

      await expect(annotate).rejects.toThrow(JournalEntryNotFoundError);
      expect(await journal.findLastStatusChange(USER_A, gameOfB)).toBeNull();
    });
  });
});
