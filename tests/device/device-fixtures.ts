import { type GameDetail, type OfflineSnapshot, SNAPSHOT_VERSION } from "@/model/device/snapshot";
import { groupStatuses } from "@/model/status/status";

import { logEntry } from "../components/journal/journal-fixtures";
import { buildCopy, buildGame, STATUSES, statusByKey } from "../model/game/library-fixtures";

export const HADES_ID = "6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b";
export const CIVILIZATION_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
export const GTA_ID = "9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a";

export const SAVED_AT = "2026-12-12T10:00:00.000Z";

export const HADES = buildGame({
  id: HADES_ID,
  title: "Hades",
  year: 2020,
  status: statusByKey("playing"),
  score: 9,
  manualPlayedMinutes: 2400,
  copies: [buildCopy({ id: "copia-hades" })],
  tags: ["roguelike"],
  review: "Cada muerte suma algo.",
});

export const CIVILIZATION = buildGame({ id: CIVILIZATION_ID, title: "Sid Meier's Civilization VI", year: 2016 });

export const GTA = buildGame({
  id: GTA_ID,
  title: "Grand Theft Auto V",
  year: 2013,
  alternativeNames: ["GTA 5", "GTA V"],
});

export function buildSnapshot(overrides: Partial<OfflineSnapshot> = {}): OfflineSnapshot {
  return {
    version: SNAPSHOT_VERSION,
    userId: "usuario-a",
    savedAt: SAVED_AT,
    locale: "es",
    avatarInitial: "L",
    showScoreLabel: true,
    statusGroups: groupStatuses(STATUSES),
    games: [HADES, CIVILIZATION, GTA],
    ...overrides,
  };
}

export function hadesDetail(overrides: Partial<GameDetail> = {}): GameDetail {
  return {
    gameId: HADES_ID,
    journal: [logEntry({ id: "sesión-hades", note: "Llegué a Elysium" })],
    review: "Cada muerte suma algo.",
    savedAt: SAVED_AT,
    ...overrides,
  };
}
