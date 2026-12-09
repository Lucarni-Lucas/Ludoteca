import { and, asc, eq, gt, inArray, isNotNull, isNull, like, or } from "drizzle-orm";

import type {
  MissingCopy,
  NewSteamGamesPlan,
  NewSyncGame,
  SteamSyncPlan,
  SteamSyncState,
  SyncNotice,
} from "@/model/store/steam-sync";
import type { Database } from "@/persistence/db";
import { toManualCatalogRow } from "@/persistence/mapper/game/game-mapper";
import { toManualImportData } from "@/persistence/mapper/import/import-mapper";
import {
  PLAYNITE_STEAM_PREFIX,
  toHistoryAppId,
  toSteamCopyState,
  toSyncCopyRow,
  toSyncHistoryRow,
  toSyncLibraryGameRow,
} from "@/persistence/mapper/store/steam-sync-mapper";
import { upsertIgdbCatalogs } from "@/persistence/repository/game/catalog-writer";
import { rearmDuplicateWarning } from "@/persistence/repository/game/duplicate-warning-writer";
import { discardOpenSourceIn } from "@/persistence/repository/import/import-repository";
import { copy } from "@/persistence/sql/copy/copy";
import { catalogGame } from "@/persistence/sql/game/catalog-game";
import { libraryGame } from "@/persistence/sql/game/library-game";
import { importItem } from "@/persistence/sql/import/import-item";
import { storeConnection } from "@/persistence/sql/store/store-connection";
import { chunk } from "@/shared/chunk";

const INSERT_CHUNK_SIZE = 500;

export type SteamSyncWriter = Readonly<{
  loadSyncState(userId: string, storeId: string): Promise<SteamSyncState>;
  /** Todo en una transacción: si algo falla, la biblioteca queda igual (`05` design.md §6). */
  applySteamSync(userId: string, storeId: string, sync: SteamSyncPlan, added: NewSteamGamesPlan): Promise<void>;
  /** Lo sumado por la sincronización después de `since`, por título. */
  listSyncNotices(userId: string, storeId: string, since: string): Promise<readonly SyncNotice[]>;
  listMissingCopies(userId: string, storeId: string, accountId: string): Promise<readonly MissingCopy[]>;
  /** Olvida la cuenta y lo traído de Steam sin confirmar, en una transacción; las copias no cambian. */
  disconnect(userId: string, storeId: string): Promise<void>;
}>;

type Tx = Database;

async function updateCopies(tx: Tx, userId: string, sync: SteamSyncPlan): Promise<void> {
  for (const update of sync.updates) {
    await tx
      .update(copy)
      .set({ playtimeMinutes: update.playtimeMinutes, storeAccountId: update.storeAccountId, missingSince: null })
      .where(and(eq(copy.userId, userId), eq(copy.id, update.copyId)));
  }

  for (const ids of chunk(sync.missing, INSERT_CHUNK_SIZE)) {
    await tx
      .update(copy)
      .set({ missingSince: sync.missingSince })
      .where(and(eq(copy.userId, userId), inArray(copy.id, ids)));
  }
}

async function insertManualGame(tx: Tx, userId: string, game: NewSyncGame, title: string): Promise<string> {
  const [catalogRow] = await tx
    .insert(catalogGame)
    .values(toManualCatalogRow(userId, toManualImportData(title, null)))
    .returning({ id: catalogGame.id });
  const [libraryRow] = await tx
    .insert(libraryGame)
    .values(toSyncLibraryGameRow(userId, catalogRow.id, game))
    .returning({ id: libraryGame.id });
  return libraryRow.id;
}

/** Los de IGDB de una vez; uno que ya estaba (otra sincronización lo sumó recién) se reutiliza sin tocarlo. */
async function insertIgdbGames(tx: Tx, userId: string, games: readonly NewSyncGame[]): Promise<Map<string, string>> {
  const igdb = games.flatMap((game) => (game.catalog.kind === "igdb" ? [{ game, data: game.catalog.game }] : []));
  const catalogIds = await upsertIgdbCatalogs(tx, igdb.map(({ data }) => data));
  const byApp = new Map<string, string>();

  for (const { game, data } of igdb) {
    const catalogGameId = catalogIds.get(data.igdbId);

    if (!catalogGameId) {
      continue;
    }

    await tx
      .insert(libraryGame)
      .values(toSyncLibraryGameRow(userId, catalogGameId, game))
      .onConflictDoNothing({ target: [libraryGame.userId, libraryGame.catalogGameId] });
    const [row] = await tx
      .select({ id: libraryGame.id })
      .from(libraryGame)
      .where(and(eq(libraryGame.userId, userId), eq(libraryGame.catalogGameId, catalogGameId)))
      .limit(1);
    byApp.set(game.appId, row.id);
  }

  return byApp;
}

async function insertGames(tx: Tx, userId: string, storeId: string, added: NewSteamGamesPlan): Promise<void> {
  const byApp = await insertIgdbGames(tx, userId, added.games);

  for (const game of added.games) {
    if (game.catalog.kind === "manual") {
      byApp.set(game.appId, await insertManualGame(tx, userId, game, game.catalog.title));
    }
  }

  const copies = [
    ...added.games.flatMap((game) => {
      const libraryGameId = byApp.get(game.appId);
      return libraryGameId ? [{ libraryGameId, appId: game.appId, playtimeMinutes: game.playtimeMinutes }] : [];
    }),
    ...added.copies,
  ].map((value) => toSyncCopyRow(userId, { ...value, storeId, storeAccountId: added.storeAccountId }));

  for (const values of chunk(copies, INSERT_CHUNK_SIZE)) {
    // Una copia que ya estaba (misma tienda y appid) no se duplica, ni vuelve a prender el aviso.
    const inserted = await tx
      .insert(copy)
      .values(values)
      .onConflictDoNothing()
      .returning({ libraryGameId: copy.libraryGameId, kind: copy.kind });
    await rearmDuplicateWarning(tx, userId, inserted);
  }
}

async function adoptCopies(tx: Tx, userId: string, added: NewSteamGamesPlan): Promise<void> {
  for (const adoption of added.adoptions) {
    // Solo si sigue sin appid: el tipo y lo demás de la copia quedan como los dejó el usuario.
    await tx
      .update(copy)
      .set({ storeGameId: adoption.appId, playtimeMinutes: adoption.playtimeMinutes, storeAccountId: added.storeAccountId })
      .where(and(eq(copy.userId, userId), eq(copy.id, adoption.copyId), isNull(copy.storeGameId)));
  }
}

async function insertHistory(tx: Tx, userId: string, added: NewSteamGamesPlan, confirmedAt: Date): Promise<void> {
  const rows = added.historyAppIds.map((appId) => toSyncHistoryRow(userId, appId, confirmedAt));

  for (const values of chunk(rows, INSERT_CHUNK_SIZE)) {
    await tx.insert(importItem).values(values).onConflictDoNothing();
  }
}

function steamHistoryOf(userId: string) {
  return and(
    eq(importItem.userId, userId),
    or(eq(importItem.source, "steam"), and(eq(importItem.source, "playnite"), like(importItem.sourceKey, `${PLAYNITE_STEAM_PREFIX}%`))),
  );
}

export function createSteamSyncWriter(db: Database): SteamSyncWriter {
  return {
    async loadSyncState(userId, storeId) {
      const [copies, history, library] = await Promise.all([
        db
          .select()
          .from(copy)
          .where(and(eq(copy.userId, userId), eq(copy.storeId, storeId))),
        db
          .select({ source: importItem.source, sourceKey: importItem.sourceKey, confirmedAt: importItem.confirmedAt })
          .from(importItem)
          .where(steamHistoryOf(userId)),
        db
          .select({ libraryGameId: libraryGame.id, igdbId: catalogGame.igdbId, title: catalogGame.title })
          .from(libraryGame)
          .innerJoin(catalogGame, eq(catalogGame.id, libraryGame.catalogGameId))
          .where(eq(libraryGame.userId, userId)),
      ]);

      return {
        copies: copies.map(toSteamCopyState),
        historyAppIds: history.filter((row) => row.confirmedAt !== null).map(toHistoryAppId),
        openReviewAppIds: history.filter((row) => row.confirmedAt === null).map(toHistoryAppId),
        library,
      };
    },

    applySteamSync(userId, storeId, sync, added) {
      return db.transaction(async (tx) => {
        const now = new Date();
        await updateCopies(tx, userId, sync);
        await adoptCopies(tx, userId, added);
        await insertGames(tx, userId, storeId, added);
        await insertHistory(tx, userId, added, now);
        await tx
          .update(storeConnection)
          .set({ lastSyncedAt: now, lastSyncFailedAt: null, lastSyncFailure: null })
          .where(and(eq(storeConnection.userId, userId), eq(storeConnection.storeId, storeId)));
      });
    },

    async listSyncNotices(userId, storeId, since) {
      const rows = await db
        .select({ title: catalogGame.title, copyCreatedAt: copy.createdAt, gameCreatedAt: libraryGame.createdAt })
        .from(copy)
        .innerJoin(libraryGame, eq(libraryGame.id, copy.libraryGameId))
        .innerJoin(catalogGame, eq(catalogGame.id, libraryGame.catalogGameId))
        .where(
          and(
            eq(copy.userId, userId),
            eq(copy.storeId, storeId),
            eq(copy.origin, "sync"),
            isNull(copy.lostAt),
            gt(copy.createdAt, new Date(since)),
          ),
        )
        .orderBy(asc(catalogGame.title));

      // El juego y su copia nacen en la misma transacción: Postgres les da el mismo `now()`.
      return rows.map((row) => ({ title: row.title, newGame: row.gameCreatedAt.getTime() === row.copyCreatedAt.getTime() }));
    },

    async listMissingCopies(userId, storeId, accountId) {
      return db
        .select({ copyId: copy.id, title: catalogGame.title })
        .from(copy)
        .innerJoin(libraryGame, eq(libraryGame.id, copy.libraryGameId))
        .innerJoin(catalogGame, eq(catalogGame.id, libraryGame.catalogGameId))
        .where(
          and(
            eq(copy.userId, userId),
            eq(copy.storeId, storeId),
            eq(copy.storeAccountId, accountId),
            isNotNull(copy.missingSince),
            isNull(copy.lostAt),
          ),
        )
        .orderBy(asc(catalogGame.title));
    },

    disconnect(userId, storeId) {
      return db.transaction(async (tx) => {
        await discardOpenSourceIn(tx, userId, "steam");
        await tx.delete(storeConnection).where(and(eq(storeConnection.userId, userId), eq(storeConnection.storeId, storeId)));
      });
    },
  };
}
