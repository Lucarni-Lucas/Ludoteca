import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { CopyKind } from "@/model/copy/copy";
import type { ImportConfirmationPlan } from "@/model/import/confirm";
import type { NewSteamGamesPlan, SteamSyncPlan } from "@/model/store/steam-sync";
import type { Status } from "@/model/status/status";
import type { Store } from "@/model/store/store";
import { writeConfirmation } from "@/persistence/repository/import/confirmation-writer";
import { createSteamSyncWriter } from "@/persistence/repository/store/steam-sync-writer";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, steamOf } from "./game-fixtures";

const TODAY = "2026-11-30";
const ACCOUNT = "76561197960287930";
const CIVILIZATION_APP_ID = "289070";
const EMPTY_SUMMARY = { games: 0, copies: 0, hidden: 0, excluded: 0 };

function syncPlan(): SteamSyncPlan {
  return { updates: [], missing: [], missingSince: TODAY, newGames: [], familyConflicts: [] };
}

function addedPlan(values: Partial<NewSteamGamesPlan>): NewSteamGamesPlan {
  return { games: [], adoptions: [], copies: [], historyAppIds: [], storeAccountId: ACCOUNT, ...values };
}

/** Una importación que suma una copia de Steam a un juego que ya está en la biblioteca. */
function importPlan(libraryGameId: string, storeId: string, kind: CopyKind = "purchased"): ImportConfirmationPlan {
  return {
    games: [
      {
        entryId: "00000000-0000-4000-8000-0000000000e1",
        target: { kind: "existing", libraryGameId },
        copies: [{ storeId, kind, storeGameId: CIVILIZATION_APP_ID, playtimeMinutes: null }],
      },
    ],
    entryIds: [],
    summary: EMPTY_SUMMARY,
  };
}

describe("volver a avisar si está repetido al entrar una copia propia", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];
  let steam: Store;
  let epic: Store;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statusesA = await seedStatuses(repositories, USER_A);
    statusesB = await seedStatuses(repositories, USER_B);
    steam = await steamOf(repositories, USER_A);
    epic = (await repositories.stores.listAvailable(USER_A)).find(({ name }) => name === "Epic Games") as Store;
  });

  afterEach(async () => {
    await database.client.close();
  });

  /** Civilization VI gratis en Epic, con el aviso apagado. */
  async function civilizationSilenced(userId = USER_A, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(293, "Civilization VI"), {
      ...entry(statuses),
      copies: [{ storeId: epic.id, kind: "free", acquiredOn: "2020-05-21", familyOwner: null }],
    });
    await repositories.games.setDuplicateWarning(userId, [gameId], false);
    return gameId;
  }

  async function warnsDuplicate(userId: string, gameId: string): Promise<boolean> {
    const game = await repositories.games.findById(userId, gameId);
    return game?.warnDuplicate !== false;
  }

  describe("copia agregada desde la ficha", () => {
    it("Copia nueva", async () => {
      const gameId = await civilizationSilenced();

      await repositories.copies.addCopy(USER_A, gameId, {
        storeId: steam.id,
        kind: "purchased",
        acquiredOn: "2023-08-10",
        familyOwner: null,
      });

      expect(await warnsDuplicate(USER_A, gameId)).toBe(true);
    });

    it("una copia Familia no lo prende", async () => {
      const gameId = await civilizationSilenced();

      await repositories.copies.addCopy(USER_A, gameId, {
        storeId: steam.id,
        kind: "family",
        acquiredOn: null,
        familyOwner: "Martín",
      });

      expect(await warnsDuplicate(USER_A, gameId)).toBe(false);
    });

    it("el usuario A no ve ni cambia nada del B", async () => {
      const gameOfB = await civilizationSilenced(USER_B, statusesB);
      const copy = { storeId: steam.id, kind: "purchased" as const, acquiredOn: null, familyOwner: null };

      const add = repositories.copies.addCopy(USER_A, gameOfB, copy);

      await expect(add).rejects.toMatchObject({ code: "GAME_NOT_FOUND" });
      expect(await warnsDuplicate(USER_B, gameOfB)).toBe(false);
    });
  });

  describe("importación confirmada", () => {
    it("una copia «Steam · Comprado» que suma a Civilization VI lo prende", async () => {
      const gameId = await civilizationSilenced();

      await writeConfirmation(database.db, USER_A, importPlan(gameId, steam.id));

      expect(await warnsDuplicate(USER_A, gameId)).toBe(true);
    });

    it("reimportar una copia que ya estaba no lo prende", async () => {
      const gameId = await civilizationSilenced();
      await writeConfirmation(database.db, USER_A, importPlan(gameId, steam.id));
      await repositories.games.setDuplicateWarning(USER_A, [gameId], false);

      await writeConfirmation(database.db, USER_A, importPlan(gameId, steam.id));

      expect(await warnsDuplicate(USER_A, gameId)).toBe(false);
    });

    it("una copia Suscripción importada no lo prende", async () => {
      const gameId = await civilizationSilenced();

      await writeConfirmation(database.db, USER_A, importPlan(gameId, steam.id, "subscription"));

      expect(await warnsDuplicate(USER_A, gameId)).toBe(false);
    });

    it("el usuario A no ve ni cambia nada del B", async () => {
      const gameOfA = await civilizationSilenced();
      const gameOfB = await civilizationSilenced(USER_B, statusesB);

      await writeConfirmation(database.db, USER_A, importPlan(gameOfA, steam.id));

      expect(await warnsDuplicate(USER_B, gameOfB)).toBe(false);
    });
  });

  describe("sincronización de Steam", () => {
    it("una sincronización que le suma a Civilization VI su copia de Steam lo prende", async () => {
      const gameId = await civilizationSilenced();
      const added = addedPlan({ copies: [{ libraryGameId: gameId, appId: CIVILIZATION_APP_ID, playtimeMinutes: 60 }] });

      await createSteamSyncWriter(database.db).applySteamSync(USER_A, steam.id, syncPlan(), added);

      expect(await warnsDuplicate(USER_A, gameId)).toBe(true);
    });

    it("adoptar una copia de Steam a mano no lo prende", async () => {
      const gameId = await civilizationSilenced();
      await repositories.copies.addCopy(USER_A, gameId, {
        storeId: steam.id,
        kind: "purchased",
        acquiredOn: null,
        familyOwner: null,
      });
      await repositories.games.setDuplicateWarning(USER_A, [gameId], false);
      const manual = (await repositories.games.findById(USER_A, gameId))?.copies.find(
        ({ storeId }) => storeId === steam.id,
      );
      const added = addedPlan({
        adoptions: [{ copyId: manual?.id ?? "", appId: CIVILIZATION_APP_ID, playtimeMinutes: 60 }],
      });

      await createSteamSyncWriter(database.db).applySteamSync(USER_A, steam.id, syncPlan(), added);

      expect(await warnsDuplicate(USER_A, gameId)).toBe(false);
    });

    it("el usuario A no ve ni cambia nada del B", async () => {
      const gameOfA = await civilizationSilenced();
      const gameOfB = await civilizationSilenced(USER_B, statusesB);
      const added = addedPlan({ copies: [{ libraryGameId: gameOfA, appId: CIVILIZATION_APP_ID, playtimeMinutes: 60 }] });

      await createSteamSyncWriter(database.db).applySteamSync(USER_A, steam.id, syncPlan(), added);

      expect(await warnsDuplicate(USER_B, gameOfB)).toBe(false);
    });
  });
});
