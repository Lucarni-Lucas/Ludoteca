import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { IgdbGameData } from "@/model/game/catalog";
import type { NewSteamGamesPlan, SteamSyncPlan } from "@/model/store/steam-sync";
import type { Status } from "@/model/status/status";
import { createStoreConnectionRepository } from "@/persistence/repository/store/store-connection-repository";
import { createSteamSyncWriter, type SteamSyncWriter } from "@/persistence/repository/store/steam-sync-writer";
import { copy } from "@/persistence/sql/copy/copy";
import { importItem } from "@/persistence/sql/import/import-item";
import { storeConnection } from "@/persistence/sql/store/store-connection";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, statusNamed, steamOf } from "../game/game-fixtures";
import { MISSING_ID, USER_A, USER_B } from "../users";

const ACCOUNT = "76561197960287930";
const TODAY = "2026-11-30";

function syncPlan(values: Partial<SteamSyncPlan> = {}): SteamSyncPlan {
  return { updates: [], missing: [], missingSince: TODAY, newGames: [], familyConflicts: [], ...values };
}

function addedPlan(values: Partial<NewSteamGamesPlan> = {}): NewSteamGamesPlan {
  return { games: [], adoptions: [], copies: [], historyAppIds: [], storeAccountId: ACCOUNT, ...values };
}

describe("createSteamSyncWriter", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let writer: SteamSyncWriter;
  let statusesA: readonly Status[];
  let steamId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    writer = createSteamSyncWriter(database.db);
    statusesA = await seedStatuses(repositories, USER_A);
    steamId = (await steamOf(repositories, USER_A)).id;
    await createStoreConnectionRepository(database.db).save(USER_A, { storeId: steamId, accountId: ACCOUNT });
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function addSteamGame(
    userId: string,
    statuses: readonly Status[],
    data: IgdbGameData,
    values: Partial<typeof copy.$inferInsert> = {},
    statusName = "Backlog",
  ): Promise<Readonly<{ gameId: string; copyId: string }>> {
    const { gameId } = await repositories.games.addIgdbGame(userId, data, entry(statuses, statusName));
    const [row] = await database.db
      .insert(copy)
      .values({ userId, libraryGameId: gameId, storeId: steamId, kind: "purchased", storeAccountId: ACCOUNT, ...values })
      .returning({ id: copy.id });
    return { gameId, copyId: row.id };
  }

  async function copyRow(copyId: string) {
    const [row] = await database.db.select().from(copy).where(eq(copy.id, copyId));
    return row;
  }

  async function addHistory(userId: string, source: "steam" | "playnite", sourceKey: string, confirmed: boolean) {
    await database.db.insert(importItem).values({
      userId,
      source,
      sourceKey,
      title: "",
      altTitles: [],
      ignStatuses: [],
      candidates: [],
      confirmedAt: confirmed ? new Date() : null,
    });
  }

  describe("loadSyncState", () => {
    it("trae las copias de Steam, la historia confirmada, lo abierto y la biblioteca con su id de IGDB", async () => {
      const hades = await addSteamGame(USER_A, statusesA, igdbData(113112, "Hades"), { storeGameId: "1145360", playtimeMinutes: 600 });
      await addHistory(USER_A, "steam", "367520", true);
      await addHistory(USER_A, "playnite", "steam:620", true);
      await addHistory(USER_A, "playnite", "epic-games:Sugar", true);
      await addHistory(USER_A, "steam", "504230", false);

      const state = await writer.loadSyncState(USER_A, steamId);

      expect(state.copies).toEqual([
        {
          copyId: hades.copyId,
          libraryGameId: hades.gameId,
          storeGameId: "1145360",
          kind: "purchased",
          lostAt: null,
          storeAccountId: ACCOUNT,
          missingSince: null,
          playtimeMinutes: 600,
        },
      ]);
      expect(state.historyAppIds.toSorted()).toEqual(["367520", "620"]);
      expect(state.openReviewAppIds).toEqual(["504230"]);
      expect(state.library).toEqual([{ libraryGameId: hades.gameId, igdbId: 113112, title: "Hades" }]);
    });
  });

  describe("applySteamSync", () => {
    it("guarda horas, cuenta, faltantes, juegos nuevos, historia y la fecha de sincronización", async () => {
      const hades = await addSteamGame(USER_A, statusesA, igdbData(113112, "Hades"), { storeGameId: "1145360", missingSince: "2026-11-01" });
      const elden = await addSteamGame(USER_A, statusesA, igdbData(119133, "Elden Ring"), { storeGameId: "1245620" });
      const backlog = statusNamed(statusesA, "Backlog");
      const celeste = igdbData(26226, "Celeste");

      await writer.applySteamSync(
        USER_A,
        steamId,
        syncPlan({ updates: [{ copyId: hades.copyId, playtimeMinutes: 780, storeAccountId: ACCOUNT }], missing: [elden.copyId] }),
        addedPlan({
          games: [
            { appId: "504230", catalog: { kind: "igdb", game: celeste }, statusId: backlog.id, statusSince: TODAY, playtimeMinutes: 0 },
            { appId: "3241660", catalog: { kind: "manual", title: "R.E.P.O." }, statusId: backlog.id, statusSince: TODAY, playtimeMinutes: 30 },
          ],
          historyAppIds: ["504230", "3241660"],
        }),
      );

      expect(await copyRow(hades.copyId)).toMatchObject({ playtimeMinutes: 780, missingSince: null });
      expect(await copyRow(elden.copyId)).toMatchObject({ missingSince: TODAY });
      const library = await repositories.games.listLibrary(USER_A);
      expect(library.map((game) => game.title).toSorted()).toEqual(["Celeste", "Elden Ring", "Hades", "R.E.P.O."]);
      const newCopy = library.find((game) => game.title === "Celeste")?.copies[0];
      expect(newCopy).toMatchObject({ kind: "purchased", storeName: "Steam" });
      const state = await writer.loadSyncState(USER_A, steamId);
      expect(state.historyAppIds.toSorted()).toEqual(["3241660", "504230"]);
      const [connection] = await database.db.select().from(storeConnection).where(eq(storeConnection.userId, USER_A));
      expect(connection.lastSyncedAt).not.toBeNull();
    });

    it("no guarda nada si algo falla a la mitad", async () => {
      const hades = await addSteamGame(USER_A, statusesA, igdbData(113112, "Hades"), { storeGameId: "1145360", playtimeMinutes: 600 });

      const apply = writer.applySteamSync(
        USER_A,
        steamId,
        syncPlan({ updates: [{ copyId: hades.copyId, playtimeMinutes: 780, storeAccountId: ACCOUNT }] }),
        addedPlan({
          // Un estado que no existe rompe la inserción del juego, después de actualizar las horas.
          games: [{ appId: "3241660", catalog: { kind: "manual", title: "R.E.P.O." }, statusId: MISSING_ID, statusSince: TODAY, playtimeMinutes: 0 }],
          historyAppIds: ["3241660"],
        }),
      );

      await expect(apply).rejects.toThrow();
      expect(await copyRow(hades.copyId)).toMatchObject({ playtimeMinutes: 600 });
      expect((await writer.loadSyncState(USER_A, steamId)).historyAppIds).toEqual([]);
      const [connection] = await database.db.select().from(storeConnection).where(eq(storeConnection.userId, USER_A));
      expect(connection.lastSyncedAt).toBeNull();
    });

    it("aplicar dos veces lo mismo no duplica copias ni historia", async () => {
      const civ = await repositories.games.addIgdbGame(USER_A, igdbData(19560, "Sid Meier's Civilization VI"), entry(statusesA));
      const plan = addedPlan({ copies: [{ libraryGameId: civ.gameId, appId: "289070", playtimeMinutes: 90 }], historyAppIds: ["289070"] });

      await writer.applySteamSync(USER_A, steamId, syncPlan(), plan);
      await writer.applySteamSync(USER_A, steamId, syncPlan(), plan);

      const copies = await database.db.select().from(copy).where(eq(copy.userId, USER_A));
      const history = await database.db.select().from(importItem).where(eq(importItem.userId, USER_A));
      expect(copies).toHaveLength(1);
      expect(copies[0]).toMatchObject({ origin: "sync", storeGameId: "289070", storeAccountId: ACCOUNT, kind: "purchased" });
      expect(history).toHaveLength(1);
    });

    it("no cambia el tipo, el estado, el puntaje ni «Oculto»", async () => {
      const tf2 = await addSteamGame(USER_A, statusesA, igdbData(1, "Team Fortress 2"), { storeGameId: "440", kind: "free" }, "Jugando");
      await repositories.games.updateScore(USER_A, tf2.gameId, 7.5);
      await repositories.games.setHidden(USER_A, [tf2.gameId], true);
      const before = await repositories.games.findById(USER_A, tf2.gameId);

      await writer.applySteamSync(USER_A, steamId, syncPlan({ updates: [{ copyId: tf2.copyId, playtimeMinutes: 1200, storeAccountId: ACCOUNT }] }), addedPlan());

      const after = await repositories.games.findById(USER_A, tf2.gameId);
      expect(after?.copies[0]).toMatchObject({ kind: "free", playtimeMinutes: 1200 });
      expect(after).toMatchObject({ status: before?.status, score: 7.5, hidden: true });
      expect(after?.status.name).toBe("Jugando");
    });

    it("adopta una copia a mano sin tocar su tipo, y no adopta una que ya tiene appid", async () => {
      const celeste = await addSteamGame(USER_A, statusesA, igdbData(26226, "Celeste"), { kind: "free", storeAccountId: null });
      const hades = await addSteamGame(USER_A, statusesA, igdbData(113112, "Hades"), { storeGameId: "1145360" });

      await writer.applySteamSync(
        USER_A,
        steamId,
        syncPlan(),
        addedPlan({
          adoptions: [
            { copyId: celeste.copyId, appId: "504230", playtimeMinutes: 30 },
            { copyId: hades.copyId, appId: "999", playtimeMinutes: 5 },
          ],
        }),
      );

      expect(await copyRow(celeste.copyId)).toMatchObject({ kind: "free", storeGameId: "504230", playtimeMinutes: 30, storeAccountId: ACCOUNT });
      expect(await copyRow(hades.copyId)).toMatchObject({ storeGameId: "1145360" });
    });
  });

  describe("avisos", () => {
    it("lista lo sumado después de la fecha: los juegos nuevos y las copias de juegos que ya estaban", async () => {
      const since = new Date(Date.now() - 60_000).toISOString();
      const civ = await repositories.games.addIgdbGame(USER_A, igdbData(19560, "Sid Meier's Civilization VI"), entry(statusesA));
      const backlog = statusNamed(statusesA, "Backlog");

      await writer.applySteamSync(
        USER_A,
        steamId,
        syncPlan(),
        addedPlan({
          games: [{ appId: "504230", catalog: { kind: "igdb", game: igdbData(26226, "Celeste") }, statusId: backlog.id, statusSince: TODAY, playtimeMinutes: 0 }],
          copies: [{ libraryGameId: civ.gameId, appId: "289070", playtimeMinutes: 0 }],
        }),
      );

      const notices = await writer.listSyncNotices(USER_A, steamId, since);
      const later = await writer.listSyncNotices(USER_A, steamId, new Date(Date.now() + 60_000).toISOString());
      expect(notices).toEqual([
        { title: "Celeste", newGame: true },
        { title: "Sid Meier's Civilization VI", newGame: false },
      ]);
      expect(later).toEqual([]);
    });

    it("lista las copias de la cuenta que faltan y no están marcadas", async () => {
      const elden = await addSteamGame(USER_A, statusesA, igdbData(119133, "Elden Ring"), { storeGameId: "1245620", missingSince: TODAY });
      await addSteamGame(USER_A, statusesA, igdbData(2, "Otra cuenta"), { storeGameId: "2", missingSince: TODAY, storeAccountId: "otra" });
      await addSteamGame(USER_A, statusesA, igdbData(3, "Marcada"), { storeGameId: "3", missingSince: TODAY, lostAt: TODAY, lostReason: "other" });

      const missing = await writer.listMissingCopies(USER_A, steamId, ACCOUNT);

      expect(missing).toEqual([{ copyId: elden.copyId, title: "Elden Ring" }]);
    });
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it("no lee ni escribe las copias, la historia ni los avisos de otro usuario", async () => {
      const statusesB = await seedStatuses(repositories, USER_B);
      const hadesB = await addSteamGame(USER_B, statusesB, igdbData(113112, "Hades"), { storeGameId: "1145360", playtimeMinutes: 10 });
      await addHistory(USER_B, "steam", "367520", true);
      const since = new Date(Date.now() - 60_000).toISOString();

      await writer.applySteamSync(
        USER_A,
        steamId,
        syncPlan({ updates: [{ copyId: hadesB.copyId, playtimeMinutes: 999, storeAccountId: ACCOUNT }], missing: [hadesB.copyId] }),
        addedPlan({ adoptions: [{ copyId: hadesB.copyId, appId: "1", playtimeMinutes: 1 }] }),
      );

      const state = await writer.loadSyncState(USER_A, steamId);
      expect(state).toEqual({ copies: [], historyAppIds: [], openReviewAppIds: [], library: [] });
      expect(await copyRow(hadesB.copyId)).toMatchObject({ playtimeMinutes: 10, missingSince: null, storeGameId: "1145360" });
      expect(await writer.listSyncNotices(USER_A, steamId, since)).toEqual([]);
      expect(await writer.listMissingCopies(USER_A, steamId, ACCOUNT)).toEqual([]);
      const historyB = await database.db.select().from(importItem).where(and(eq(importItem.userId, USER_B)));
      expect(historyB).toHaveLength(1);
    });
  });
});
