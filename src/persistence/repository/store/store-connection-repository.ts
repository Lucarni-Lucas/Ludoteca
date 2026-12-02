import { and, eq, isNull } from "drizzle-orm";

import type {
  ConnectionToSync,
  NewStoreConnection,
  StoreConnection,
  SteamSyncFailure,
  SyncConnection,
} from "@/model/store/store-connection";
import { STEAM_SLUG } from "@/model/store/store";
import type { Database } from "@/persistence/db";
import {
  toNewStoreConnectionRow,
  toStoreConnection,
  toSyncConnection,
} from "@/persistence/mapper/store/store-connection-mapper";
import { store } from "@/persistence/sql/store/store";
import { storeConnection } from "@/persistence/sql/store/store-connection";

export type StoreConnectionRepository = Readonly<{
  findByStore(userId: string, storeId: string): Promise<StoreConnection | null>;
  save(userId: string, value: NewStoreConnection): Promise<StoreConnection>;
  findForSync(userId: string, storeId: string): Promise<SyncConnection | null>;
  markSyncFailed(userId: string, storeId: string, failure: SteamSyncFailure): Promise<void>;
  /** La carga inicial queda hecha; una fecha que ya estaba no se pisa (`05` design.md §19). */
  markInitialLoad(userId: string, storeId: string): Promise<void>;
  /** «Entendido»: lo sumado hasta ahora ya se avisó. */
  dismissNotice(userId: string, storeId: string): Promise<void>;
  remove(userId: string, storeId: string): Promise<void>;
  /**
   * Las cuentas de Steam de **todos** los usuarios. Es la única consulta que no filtra por usuario: la usa solo el
   * cron, que no tiene sesión, y devuelve nada más que usuario, tienda y cuenta (`05` design.md §15).
   */
  listForSync(): Promise<readonly ConnectionToSync[]>;
}>;

function ownConnection(userId: string, storeId: string) {
  return and(eq(storeConnection.userId, userId), eq(storeConnection.storeId, storeId));
}

export function createStoreConnectionRepository(db: Database): StoreConnectionRepository {
  return {
    async findByStore(userId, storeId) {
      const [row] = await db.select().from(storeConnection).where(ownConnection(userId, storeId)).limit(1);
      return row ? toStoreConnection(row) : null;
    },

    async save(userId, value) {
      // Conectar otra cuenta de la misma tienda la reemplaza; la fecha de sincronización queda como estaba.
      const [row] = await db
        .insert(storeConnection)
        .values(toNewStoreConnectionRow(userId, value))
        .onConflictDoUpdate({
          target: [storeConnection.userId, storeConnection.storeId],
          set: { accountId: value.accountId },
        })
        .returning();
      return toStoreConnection(row);
    },

    async findForSync(userId, storeId) {
      const [row] = await db.select().from(storeConnection).where(ownConnection(userId, storeId)).limit(1);
      return row ? toSyncConnection(row) : null;
    },

    async markSyncFailed(userId, storeId, failure) {
      await db
        .update(storeConnection)
        .set({ lastSyncFailedAt: new Date(), lastSyncFailure: failure })
        .where(ownConnection(userId, storeId));
    },

    async markInitialLoad(userId, storeId) {
      await db
        .update(storeConnection)
        .set({ initialLoadAt: new Date() })
        .where(and(ownConnection(userId, storeId), isNull(storeConnection.initialLoadAt)));
    },

    async dismissNotice(userId, storeId) {
      await db.update(storeConnection).set({ noticeSeenAt: new Date() }).where(ownConnection(userId, storeId));
    },

    async remove(userId, storeId) {
      await db.delete(storeConnection).where(ownConnection(userId, storeId));
    },

    async listForSync() {
      return db
        .select({ userId: storeConnection.userId, storeId: storeConnection.storeId, accountId: storeConnection.accountId })
        .from(storeConnection)
        .innerJoin(store, eq(store.id, storeConnection.storeId))
        .where(and(eq(store.slug, STEAM_SLUG), isNull(store.userId)));
    },
  };
}
