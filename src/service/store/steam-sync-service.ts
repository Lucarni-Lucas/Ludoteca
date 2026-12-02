import type { IgdbSearchResult } from "@/model/game/catalog";
import type { MatchedGame } from "@/model/import/import-entry";
import { SteamNotConnectedError } from "@/model/store/errors";
import {
  addedTitles,
  MAX_NEW_GAMES_PER_SYNC,
  type NewSteamGamesPlan,
  pickSteamMatches,
  planNewSteamGames,
  planSteamSync,
  type SteamGameMatch,
  type SteamOwnedGame,
  type SteamSyncPlan,
  type SteamSyncResult,
  type SteamSyncState,
  titlesToSearch,
} from "@/model/store/steam-sync";
import type { ConnectionToSync, SteamSyncFailure, SyncConnection } from "@/model/store/store-connection";
import { STEAM_SLUG, type Store } from "@/model/store/store";
import type { Status } from "@/model/status/status";
import { isAppError } from "@/shared/app-error";
import type { Clock } from "@/shared/clock";
import { logger } from "@/shared/logger";

/** Los códigos de los errores del adapter de Steam: se comparan por código, nunca con `instanceof`. */
const PRIVATE_CODE = "STEAM_GAMES_PRIVATE";
const STEAM_FAILURE_CODES = new Set([PRIVATE_CODE, "STEAM_UNAVAILABLE", "STEAM_TIMEOUT", "STEAM_NOT_CONFIGURED"]);

export type SteamSyncServiceDependencies = Readonly<{
  connections: Readonly<{
    findForSync(userId: string, storeId: string): Promise<SyncConnection | null>;
    markSyncFailed(userId: string, storeId: string, failure: SteamSyncFailure): Promise<void>;
    listForSync(): Promise<readonly ConnectionToSync[]>;
  }>;
  writer: Readonly<{
    loadSyncState(userId: string, storeId: string): Promise<SteamSyncState>;
    applySteamSync(userId: string, storeId: string, sync: SteamSyncPlan, added: NewSteamGamesPlan): Promise<void>;
  }>;
  stores: Readonly<{ listAvailable(userId: string): Promise<readonly Store[]> }>;
  steam: Readonly<{ listOwnedGames(steamId: string): Promise<readonly SteamOwnedGame[]> }>;
  igdb: Readonly<{
    findByExternalIds(store: "steam", uids: readonly string[]): Promise<ReadonlyMap<string, number>>;
    searchMany(titles: readonly string[]): Promise<ReadonlyMap<string, readonly IgdbSearchResult[]>>;
    getGamesData(igdbIds: readonly number[]): Promise<ReadonlyMap<number, MatchedGame>>;
  }>;
  statusService: Readonly<{ listStatuses(userId: string): Promise<readonly Status[]> }>;
  clock: Clock;
}>;

export type SyncAllSummary = Readonly<{ synced: number; failed: number }>;

export type SteamSyncService = Readonly<{
  /** El cron y «Sincronizar ahora» corren esto mismo (`05` design.md §6). */
  syncUser(userId: string): Promise<SteamSyncResult>;
  /** El cron: todas las cuentas de a una; la falla de una no frena a las demás. */
  syncAll(): Promise<SyncAllSummary>;
}>;

/** `null` si el error no es de Steam: uno de la base no es una falla de sincronización y se propaga. */
function steamFailureOf(error: unknown): SteamSyncFailure | null {
  if (!isAppError(error) || !STEAM_FAILURE_CODES.has(error.code)) {
    return null;
  }

  return error.code === PRIVATE_CODE ? "private" : "unavailable";
}

export function createSteamSyncService(deps: SteamSyncServiceDependencies): SteamSyncService {
  const { connections, writer, stores, steam, igdb, statusService, clock } = deps;

  async function steamStoreOf(userId: string): Promise<Store> {
    const store = (await stores.listAvailable(userId)).find(({ slug }) => slug === STEAM_SLUG);

    if (!store) {
      throw new SteamNotConnectedError();
    }

    return store;
  }

  async function matchesOf(games: readonly SteamOwnedGame[]): Promise<ReadonlyMap<string, SteamGameMatch>> {
    const byAppId = await igdb.findByExternalIds("steam", games.map((game) => game.appId));
    const titles = titlesToSearch(games, byAppId);
    const byTitle = titles.length > 0 ? await igdb.searchMany(titles) : new Map<string, readonly IgdbSearchResult[]>();
    const picked = pickSteamMatches(games, byAppId, byTitle);
    const ids = [...new Set([...picked.values()].flatMap((id) => (id === null ? [] : [id])))];
    const data = ids.length > 0 ? await igdb.getGamesData(ids) : new Map<number, MatchedGame>();

    return new Map([...picked].map(([appId, id]) => [appId, id === null ? null : (data.get(id) ?? null)]));
  }

  /**
   * Si IGDB falla, los juegos nuevos quedan para la próxima sincronización, sin historia; las horas y los avisos
   * se guardan igual (design.md §7). No es una falla de Steam.
   */
  async function planAdded(userId: string, newGames: readonly SteamOwnedGame[], state: SteamSyncState, accountId: string) {
    const context = { accountId, today: clock.today() };

    if (newGames.length === 0) {
      return planNewSteamGames([], new Map(), state, { ...context, statuses: [] });
    }

    const batch = newGames.slice(0, MAX_NEW_GAMES_PER_SYNC);
    const statuses = await statusService.listStatuses(userId);
    const matches = await matchesOrNull(batch);

    return matches
      ? planNewSteamGames(batch, matches, state, { ...context, statuses })
      : planNewSteamGames([], new Map(), state, { ...context, statuses });
  }

  async function matchesOrNull(games: readonly SteamOwnedGame[]): Promise<ReadonlyMap<string, SteamGameMatch> | null> {
    try {
      return await matchesOf(games);
    } catch (error) {
      if (!isAppError(error)) {
        throw error;
      }

      logger.warn("No se pudieron cruzar los juegos nuevos de Steam: quedan para la próxima", { code: error.code });
      return null;
    }
  }

  async function syncConnection(userId: string, store: Store, connection: SyncConnection): Promise<SteamSyncResult> {
    let owned: readonly SteamOwnedGame[];

    try {
      owned = await steam.listOwnedGames(connection.accountId);
    } catch (error) {
      const failure = steamFailureOf(error);

      if (!failure) {
        throw error;
      }

      await connections.markSyncFailed(userId, store.id, failure);
      return { kind: "failed", failure };
    }

    const state = await writer.loadSyncState(userId, store.id);
    const plan = planSteamSync(owned, state, {
      accountId: connection.accountId,
      today: clock.today(),
      initialLoadDone: connection.initialLoadAt !== null,
    });

    if (plan.familyConflicts.length > 0) {
      logger.warn("Juegos de la cuenta de Steam que ya son copias Familia", { appIds: plan.familyConflicts });
    }

    const added = await planAdded(userId, plan.newGames, state, connection.accountId);
    await writer.applySteamSync(userId, store.id, plan, added);
    return addedTitles(added, state);
  }

  async function syncUser(userId: string): Promise<SteamSyncResult> {
    const store = await steamStoreOf(userId);
    const connection = await connections.findForSync(userId, store.id);

    if (!connection) {
      throw new SteamNotConnectedError();
    }

    return syncConnection(userId, store, connection);
  }

  return {
    syncUser,

    async syncAll() {
      let synced = 0;
      let failed = 0;

      for (const { userId } of await connections.listForSync()) {
        try {
          const result = await syncUser(userId);
          synced += result.kind === "synced" ? 1 : 0;
          failed += result.kind === "failed" ? 1 : 0;
        } catch (error) {
          logger.warn("Falló la sincronización de una cuenta de Steam", { error });
          failed += 1;
        }
      }

      return { synced, failed };
    },
  };
}
