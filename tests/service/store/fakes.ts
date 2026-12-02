import { vi } from "vitest";

import type { IgdbSearchResult } from "@/model/game/catalog";
import type { MatchedGame } from "@/model/import/import-entry";
import type { NewSteamGamesPlan, SteamOwnedGame, SteamSyncPlan, SteamSyncState } from "@/model/store/steam-sync";
import type { ConnectionToSync, SyncConnection } from "@/model/store/store-connection";
import type { Store } from "@/model/store/store";
import { DEFAULT_STATUSES, type Status } from "@/model/status/status";
import { AppError } from "@/shared/app-error";

export const STEAM: Store = { id: "store-steam", name: "Steam", slug: "steam" };
export const ACCOUNT = "76561197960287930";
export const TODAY = "2026-11-30";
export const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: `id-${value.systemKey}` }));

/** Un error con el código de los del adapter de Steam o de IGDB: el servicio los reconoce por código. */
export class FakeProviderError extends AppError {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export function syncConnection(values: Partial<SyncConnection> = {}): SyncConnection {
  return {
    storeId: STEAM.id,
    accountId: ACCOUNT,
    lastSyncedAt: null,
    initialLoadAt: "2026-11-20T12:00:00.000Z",
    lastSyncFailedAt: null,
    lastSyncFailure: null,
    noticeSeenAt: null,
    connectedAt: "2026-11-20T12:00:00.000Z",
    ...values,
  };
}

export function createFakeSyncConnections(byUser: Readonly<Record<string, SyncConnection>> = {}) {
  return {
    findForSync: vi.fn(async (userId: string) => byUser[userId] ?? null),
    markSyncFailed: vi.fn(async () => undefined),
    listForSync: vi.fn(
      async (): Promise<readonly ConnectionToSync[]> =>
        Object.entries(byUser).map(([userId, connection]) => ({ userId, storeId: connection.storeId, accountId: connection.accountId })),
    ),
  };
}

/** `failFor`: los usuarios cuya base falla al leer el estado. */
export function createFakeWriter(state: Partial<SteamSyncState> = {}, failFor: readonly string[] = []) {
  return {
    loadSyncState: vi.fn(async (userId: string, _storeId: string): Promise<SteamSyncState> => {
      if (failFor.includes(userId)) {
        throw new FakeProviderError("DATABASE_UNAVAILABLE");
      }

      return { copies: [], historyAppIds: [], openReviewAppIds: [], library: [], ...state };
    }),
    applySteamSync: vi.fn(async (_userId: string, _storeId: string, _sync: SteamSyncPlan, _added: NewSteamGamesPlan) => undefined),
  };
}

export function createFakeSteamAccount(games: readonly SteamOwnedGame[] | Error) {
  return {
    listOwnedGames: vi.fn(async (): Promise<readonly SteamOwnedGame[]> => {
      if (games instanceof Error) {
        throw games;
      }

      return games;
    }),
  };
}

type FakeIgdbData = Readonly<{
  byAppId?: ReadonlyMap<string, number>;
  byTitle?: ReadonlyMap<string, readonly IgdbSearchResult[]>;
  games?: ReadonlyMap<number, MatchedGame>;
  failure?: Error;
}>;

export function createFakeSyncIgdb({ byAppId = new Map(), byTitle = new Map(), games = new Map(), failure }: FakeIgdbData = {}) {
  return {
    findByExternalIds: vi.fn(async (_store: string, uids: readonly string[]) => {
      if (failure) {
        throw failure;
      }

      return new Map(uids.flatMap((uid) => {
        const igdbId = byAppId.get(uid);
        return igdbId === undefined ? [] : [[uid, igdbId] as const];
      }));
    }),
    searchMany: vi.fn(async (titles: readonly string[]) => new Map(titles.map((title) => [title, byTitle.get(title) ?? []]))),
    getGamesData: vi.fn(async (ids: readonly number[]) =>
      new Map(ids.flatMap((id) => {
        const game = games.get(id);
        return game ? [[id, game] as const] : [];
      })),
    ),
  };
}

export function matched(igdbId: number, title: string): MatchedGame {
  return { igdbId, title, year: 2018, developer: null, coverUrl: null, pageUrl: null, estimatedHours: null, endless: false, multiplayerOnly: false };
}

export function owned(appId: string, title: string, values: Partial<SteamOwnedGame> = {}): SteamOwnedGame {
  return { appId, title, playtimeMinutes: 0, recentMinutes: 0, ...values };
}

export function fakeStores(stores: readonly Store[] = [STEAM]) {
  return { listAvailable: vi.fn(async () => stores) };
}

export function fakeStatusService() {
  return { listStatuses: vi.fn(async () => STATUSES) };
}

export const FIXED_CLOCK = { today: () => TODAY, now: () => new Date("2026-11-30T15:00:00.000Z") };
