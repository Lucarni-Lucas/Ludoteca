import type { IgdbGameData } from "@/model/game/catalog";
import type { SteamCopyState, SteamOwnedGame, SteamSyncState } from "@/model/store/steam-sync";

export const ACCOUNT = "76561197960287930";
export const OTHER_ACCOUNT = "76561197960287931";
export const TODAY = "2026-11-30";

// Appids reales de Steam.
export const APP = {
  hades: "1145360",
  tf2: "440",
  eldenRing: "1245620",
  celeste: "504230",
  portal2: "620",
  civ6: "289070",
  homicipherDemo: "2793170",
  hollowKnight: "367520",
} as const;

export function owned(appId: string, title: string, values: Partial<SteamOwnedGame> = {}): SteamOwnedGame {
  return { appId, title, playtimeMinutes: 0, recentMinutes: 0, ...values };
}

export function steamCopy(copyId: string, values: Partial<SteamCopyState> = {}): SteamCopyState {
  return {
    copyId,
    libraryGameId: `game-${copyId}`,
    storeGameId: null,
    kind: "purchased",
    lostAt: null,
    storeAccountId: ACCOUNT,
    missingSince: null,
    playtimeMinutes: null,
    ...values,
  };
}

export function syncState(values: Partial<SteamSyncState> = {}): SteamSyncState {
  return { copies: [], historyAppIds: [], openReviewAppIds: [], library: [], ...values };
}

export function igdbGame(igdbId: number, title: string): IgdbGameData {
  return { igdbId, title, year: 2018, developer: null, coverUrl: null, pageUrl: null, estimatedHours: null, endless: false };
}
