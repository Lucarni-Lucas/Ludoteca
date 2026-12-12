import { index, pgTable, unique, uuid } from "drizzle-orm/pg-core";

import { primaryId, timestamps } from "../columns";
import { reason } from "../status/reason";
import { journalEntry } from "./journal-entry";

/** Los motivos elegidos al abandonar un juego; se van con su entrada del diario. */
export const journalEntryReason = pgTable(
  "journal_entry_reason",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    journalEntryId: uuid("journal_entry_id")
      .notNull()
      .references(() => journalEntry.id, { onDelete: "cascade" }),
    reasonId: uuid("reason_id")
      .notNull()
      .references(() => reason.id),
    ...timestamps(),
  },
  (table) => [
    unique("journal_entry_reason_entry_reason_unique").on(table.journalEntryId, table.reasonId),
    index("journal_entry_reason_user_id_idx").on(table.userId),
    index("journal_entry_reason_reason_id_idx").on(table.reasonId),
  ],
).enableRLS();
