/** Por qué falló la última sincronización: el perfil privado no se arregla solo, lo demás quizás sí. */
export const STEAM_SYNC_FAILURES = ["unavailable", "private"] as const;

export type SteamSyncFailure = (typeof STEAM_SYNC_FAILURES)[number];

/** Una cuenta de una tienda conectada: en Steam, `accountId` es el SteamID64. */
export type StoreConnection = Readonly<{
  storeId: string;
  accountId: string;
  /** La última sincronización o importación confirmada de esta cuenta. */
  lastSyncedAt: string | null;
}>;

export type NewStoreConnection = Pick<StoreConnection, "storeId" | "accountId">;

/** La conexión con lo que necesitan la sincronización y la tarjeta de Steam (`05` design.md §7, §9, §11). */
export type SyncConnection = StoreConnection &
  Readonly<{
    /** Vacío hasta confirmar la primera importación de esta cuenta. */
    initialLoadAt: string | null;
    lastSyncFailedAt: string | null;
    lastSyncFailure: SteamSyncFailure | null;
    /** Lo sumado después de este instante se avisa; vacío, desde que se conectó. */
    noticeSeenAt: string | null;
    connectedAt: string;
  }>;

/** Lo único que el cron sabe de cada cuenta antes de sincronizarla con los métodos de siempre (`05` §15). */
export type ConnectionToSync = Readonly<{ userId: string; storeId: string; accountId: string }>;

/** La falla se muestra solo si es más nueva que la última sincronización que anduvo (`05` design.md §9). */
export function currentFailure(connection: SyncConnection): SteamSyncFailure | null {
  const { lastSyncFailedAt, lastSyncedAt, lastSyncFailure } = connection;

  if (lastSyncFailedAt === null || lastSyncFailure === null) {
    return null;
  }

  return lastSyncedAt === null || Date.parse(lastSyncFailedAt) > Date.parse(lastSyncedAt) ? lastSyncFailure : null;
}

/** Desde cuándo se avisa lo sumado: el último «Entendido» o, si nunca se tocó, la conexión. */
export function noticesSince(connection: SyncConnection): string {
  return connection.noticeSeenAt ?? connection.connectedAt;
}
