import { date, index, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { JOURNAL_ENTRY_KINDS } from "../../../model/journal/journal-entry";
import { primaryId, timestamps } from "../columns";
import { libraryGame } from "../game/library-game";
import { status } from "../status/status";

export const journalEntryKindEnum = pgEnum("journal_entry_kind", JOURNAL_ENTRY_KINDS);

/**
 * Lo anotado (`log`) y los cambios de estado (`status_change`). Los estados solo los tiene un cambio de estado;
 * «una entrada anotada tiene tiempo o texto» lo exige el modelo, no un `check`, que pediría SQL crudo.
 */
export const journalEntry = pgTable(
  "journal_entry",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    // «Quitar de la biblioteca» depende de esta cascada.
    libraryGameId: uuid("library_game_id")
      .notNull()
      .references(() => libraryGame.id, { onDelete: "cascade" }),
    kind: journalEntryKindEnum("kind").notNull(),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    fromStatusId: uuid("from_status_id").references(() => status.id),
    toStatusId: uuid("to_status_id").references(() => status.id),
    note: text("note"),
    // En minutos, como copy.playtime_minutes; vacío es «sin tiempo», una nota.
    durationMinutes: integer("duration_minutes"),
    // Las horas jugadas del juego al pasar a «Abandonado» (07 design.md §7).
    playedMinutes: integer("played_minutes"),
    ...timestamps(),
  },
  (table) => [
    index("journal_entry_user_id_idx").on(table.userId),
    // Reemplaza al índice por juego: el diario se lee por juego y ordenado por fecha.
    index("journal_entry_library_game_occurred_on_idx").on(table.libraryGameId, table.occurredOn),
  ],
).enableRLS();
