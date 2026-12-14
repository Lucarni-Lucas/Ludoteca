import { pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { primaryId, timestamps } from "../columns";

/**
 * Un dispositivo con los avisos activados. La única es por usuario: dos cuentas en el mismo navegador comparten el
 * `endpoint`, y ninguna pisa la fila de la otra (`09` design.md §10).
 */
export const pushSubscription = pgTable(
  "push_subscription",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    endpoint: text("endpoint").notNull(),
    // Las claves con que el navegador descifra cada aviso.
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    ...timestamps(),
  },
  (table) => [unique("push_subscription_user_endpoint_unique").on(table.userId, table.endpoint)],
).enableRLS();
