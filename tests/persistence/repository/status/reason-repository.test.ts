import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ReasonNotFoundError } from "@/model/status/errors";
import { DEFAULT_REASONS } from "@/model/status/reason";
import { createJournalRepository } from "@/persistence/repository/journal/journal-repository";
import { createReasonRepository, type ReasonRepository } from "@/persistence/repository/status/reason-repository";
import { journalEntry } from "@/persistence/sql/journal/journal-entry";
import { journalEntryReason } from "@/persistence/sql/journal/journal-entry-reason";
import { createReasonService } from "@/service/status/reason-service";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, seedStatuses, statusNamed, TODAY } from "../game/game-fixtures";
import { MISSING_ID, USER_A, USER_B } from "../users";

describe("createReasonRepository", () => {
  let database: TestDatabase;
  let reasons: ReasonRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    reasons = createReasonRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("el usuario nuevo arranca con los motivos de fábrica, en orden", async () => {
    const service = createReasonService({ reasonRepo: reasons });

    const listed = await service.listReasons(USER_A);

    expect(listed.map(({ name }) => name)).toEqual(DEFAULT_REASONS.map(({ name }) => name));
  });

  it("dos pedidos a la vez no los duplican", async () => {
    const service = createReasonService({ reasonRepo: reasons });

    await Promise.all([service.listReasons(USER_A), service.listReasons(USER_A)]);

    expect(await reasons.listByUser(USER_A)).toHaveLength(DEFAULT_REASONS.length);
  });

  it("agrega y renombra", async () => {
    const added = await reasons.insert(USER_A, { name: "Me lo spoilearon", position: 7, systemKey: null });

    await reasons.rename(USER_A, added.id, "Spoilers");

    expect(await reasons.listByUser(USER_A)).toEqual([{ ...added, name: "Spoilers" }]);
  });

  it("un motivo quitado deja de listarse pero la fila sigue para el diario", async () => {
    await reasons.insertDefaults(USER_A, DEFAULT_REASONS);
    const [, tooHard] = await reasons.listByUser(USER_A);

    await reasons.markRemoved(USER_A, tooHard.id);

    const listed = await reasons.listByUser(USER_A);
    expect(listed.map(({ name }) => name)).not.toContain("Muy difícil");
    expect(await reasons.findCurrentIds(USER_A, [tooHard.id])).toEqual([]);
    expect(await reasons.hasAny(USER_A)).toBe(true);
  });

  it("Quitar un motivo usado: deja de listarse y el diario de Elden Ring lo sigue mostrando", async () => {
    const repositories = createRepositories(database);
    const statuses = await seedStatuses(repositories, USER_A);
    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(119133, "Elden Ring"), entry(statuses, "Jugando"));
    const abandoned = statusNamed(statuses, "Abandonado");
    const occurred = { occurredOn: TODAY, fromStatusId: statusNamed(statuses, "Jugando").id, toStatusId: abandoned.id };
    await repositories.games.applyStatusChange(USER_A, gameId, { statusId: abandoned.id, statusSince: TODAY, entry: occurred });
    await reasons.insertDefaults(USER_A, DEFAULT_REASONS);
    const tooHard = (await reasons.listByUser(USER_A)).find(({ name }) => name === "Muy difícil");
    const [change] = await database.db.select({ id: journalEntry.id }).from(journalEntry);
    await database.db.insert(journalEntryReason).values({ userId: USER_A, journalEntryId: change.id, reasonId: tooHard?.id ?? "" });

    await reasons.markRemoved(USER_A, tooHard?.id ?? "");

    const [shown] = await createJournalRepository(database.db).listForGame(USER_A, gameId);
    expect((await reasons.listByUser(USER_A)).map(({ name }) => name)).not.toContain("Muy difícil");
    expect(shown).toMatchObject({ kind: "status_change", reasons: [{ name: "Muy difícil", systemKey: "too_hard" }] });
  });

  it("quien quitó todos no los recupera solos", async () => {
    const service = createReasonService({ reasonRepo: reasons });
    const initial = await service.listReasons(USER_A);
    for (const reason of initial) {
      await reasons.markRemoved(USER_A, reason.id);
    }

    const listed = await service.listReasons(USER_A);

    expect(listed).toEqual([]);
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it("no ve, renombra ni quita los motivos del B", async () => {
      await reasons.insertDefaults(USER_B, DEFAULT_REASONS);
      const [ofB] = await reasons.listByUser(USER_B);

      const rename = reasons.rename(USER_A, ofB.id, "Ajeno");
      const remove = reasons.markRemoved(USER_A, ofB.id);

      await expect(rename).rejects.toThrow(ReasonNotFoundError);
      await expect(remove).rejects.toThrow(ReasonNotFoundError);
      expect(await reasons.listByUser(USER_A)).toEqual([]);
      expect(await reasons.findCurrentIds(USER_A, [ofB.id])).toEqual([]);
      expect((await reasons.listByUser(USER_B))[0]).toEqual(ofB);
    });

    it("un id que no existe lo informa", async () => {
      const missing = MISSING_ID;

      const rename = reasons.rename(USER_A, missing, "Nada");

      await expect(rename).rejects.toThrow(ReasonNotFoundError);
    });
  });
});
