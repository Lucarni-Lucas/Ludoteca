import { boolean, integer, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import type { StatusColor } from "../../../model/status/status";
import { STATUS_GROUPS } from "../../../model/status/status-group";
import { primaryId, timestamps } from "../columns";

export const statusGroupEnum = pgEnum("status_group", STATUS_GROUPS);

export const status = pgTable(
  "status",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    statusGroup: statusGroupEnum("status_group").notNull(),
    name: text("name").notNull(),
    color: text("color").$type<StatusColor>().notNull(),
    position: integer("position").notNull(),
    systemKey: text("system_key"),
    // Desactivado es «no me lo ofrezcas»: los juegos que lo tienen lo conservan (07 design.md §6).
    active: boolean("active").notNull().default(true),
    // Borrar un estado propio no borra la fila: los cambios de estado del diario lo siguen nombrando.
    removedAt: timestamp("removed_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [unique("status_user_system_key_unique").on(table.userId, table.systemKey)],
).enableRLS();
