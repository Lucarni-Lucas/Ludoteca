import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { planGameStatusChange } from "@/model/game/game-status";
import type { Status } from "@/model/status/status";
import { createJournalRepository } from "@/persistence/repository/journal/journal-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, statusNamed, TODAY } from "./game-fixtures";

describe("las horas al abandonar quedan en el diario", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statuses: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statuses = await seedStatuses(repositories, USER_A);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("writeStatusChange guarda los minutos de la entrada", async () => {
    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(17, "Grand Theft Auto V"), {
      ...entry(statuses, "Jugando"),
      playedMinutes: 840,
    });
    const game = await repositories.games.findById(USER_A, gameId);
    const { plan } = planGameStatusChange(game!, statusNamed(statuses, "Abandonado"), TODAY);

    await repositories.games.applyStatusChange(USER_A, gameId, plan);

    const [change] = await createJournalRepository(database.db).listForGame(USER_A, gameId);
    expect(change).toMatchObject({ kind: "status_change", status: { name: "Abandonado" }, playedMinutes: 840, reasons: [] });
  });
});
