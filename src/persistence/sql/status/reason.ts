import { integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { primaryId, timestamps } from "../columns";

/**
 * Los motivos para dejar un juego. Quitar uno le pone `removed_at` en lugar de borrar la fila: el diario lo sigue
 * nombrando. `system_key`, como en los estados, marca los de fábrica.
 */
export const reason = pgTable(
  "reason",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    name: text("name").notNull(),
    position: integer("position").notNull(),
    systemKey: text("system_key"),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [unique("reason_user_system_key_unique").on(table.userId, table.systemKey)],
).enableRLS();
