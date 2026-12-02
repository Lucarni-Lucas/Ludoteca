import { pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { STEAM_SYNC_FAILURES } from "../../../model/store/store-connection";
import { primaryId, timestamps } from "../columns";
import { store } from "./store";

export const steamSyncFailureEnum = pgEnum("steam_sync_failure", STEAM_SYNC_FAILURES);

/** Una sola cuenta por tienda y usuario: conectar otra reemplaza la anterior. */
export const storeConnection = pgTable(
  "store_connection",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => store.id),
    accountId: text("account_id").notNull(),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    // Vacío hasta confirmar la primera importación de esta cuenta: antes, la sincronización no suma juegos (design.md §7).
    initialLoadAt: timestamp("initial_load_at", { withTimezone: true }),
    lastSyncFailedAt: timestamp("last_sync_failed_at", { withTimezone: true }),
    lastSyncFailure: steamSyncFailureEnum("last_sync_failure"),
    // Lo sumado por la sincronización después de este instante se avisa en Tiendas (design.md §11).
    noticeSeenAt: timestamp("notice_seen_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [unique("store_connection_user_store_unique").on(table.userId, table.storeId)],
).enableRLS();
