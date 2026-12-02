import type { SteamCopyState } from "@/model/store/steam-sync";
import type { copy } from "@/persistence/sql/copy/copy";
import type { importItem } from "@/persistence/sql/import/import-item";
import type { libraryGame } from "@/persistence/sql/game/library-game";

type CopyRow = typeof copy.$inferSelect;

/** El prefijo con que Playnite guarda los juegos de Steam en `source_key` (`04` design.md §4). */
export const PLAYNITE_STEAM_PREFIX = "steam:";

export function toSteamCopyState(
  row: Pick<CopyRow, "id" | "libraryGameId" | "storeGameId" | "kind" | "lostAt" | "storeAccountId" | "missingSince" | "playtimeMinutes">,
): SteamCopyState {
  return {
    copyId: row.id,
    libraryGameId: row.libraryGameId,
    storeGameId: row.storeGameId,
    kind: row.kind,
    lostAt: row.lostAt,
    storeAccountId: row.storeAccountId,
    missingSince: row.missingSince,
    playtimeMinutes: row.playtimeMinutes,
  };
}

/** El appid de una fila de historia: el `source_key` en Steam, y sin el prefijo en Playnite. */
export function toHistoryAppId(row: Pick<typeof importItem.$inferSelect, "source" | "sourceKey">): string {
  return row.source === "playnite" ? row.sourceKey.slice(PLAYNITE_STEAM_PREFIX.length) : row.sourceKey;
}

export type SyncCopyValues = Readonly<{
  libraryGameId: string;
  storeId: string;
  appId: string;
  playtimeMinutes: number;
  storeAccountId: string;
}>;

/** Una copia que trae la sincronización es «Steam · Comprado»: Steam no dice si fue gratis (spec). */
export function toSyncCopyRow(userId: string, values: SyncCopyValues): typeof copy.$inferInsert {
  return {
    userId,
    libraryGameId: values.libraryGameId,
    storeId: values.storeId,
    kind: "purchased",
    storeGameId: values.appId,
    playtimeMinutes: values.playtimeMinutes,
    storeAccountId: values.storeAccountId,
    origin: "sync",
  };
}

export function toSyncLibraryGameRow(
  userId: string,
  catalogGameId: string,
  values: Readonly<{ statusId: string; statusSince: string }>,
): typeof libraryGame.$inferInsert {
  return { userId, catalogGameId, statusId: values.statusId, statusSince: values.statusSince };
}

/** Lo mismo que queda de una fila confirmada de la importación: la fuente, el appid y que ya pasó (`04` §18). */
export function toSyncHistoryRow(userId: string, appId: string, confirmedAt: Date): typeof importItem.$inferInsert {
  return {
    userId,
    source: "steam",
    sourceKey: appId,
    title: "",
    altTitles: [],
    ignStatuses: [],
    candidates: [],
    matchState: "matched",
    confirmedAt,
  };
}
