import { boolean, date, index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { hoursColumn, primaryId, scoreColumn, timestamps } from "../columns";
import { status } from "../status/status";
import { catalogGame } from "./catalog-game";

/** En `estimated_hours`, `endless` y `cover_url`, vacío significa «usá el dato del catálogo». */
export const libraryGame = pgTable(
  "library_game",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    catalogGameId: uuid("catalog_game_id")
      .notNull()
      .references(() => catalogGame.id),
    statusId: uuid("status_id")
      .notNull()
      .references(() => status.id),
    statusSince: date("status_since", { mode: "string" }).notNull(),
    score: scoreColumn("score"),
    // Antes «Sin interés» (`not_interested`): lo tenés pero no lo pensás jugar.
    hidden: boolean("hidden").notNull().default(false),
    // La marca «100%» de un juego en «Completado» (04 design.md §22).
    hundredPercent: boolean("hundred_percent").notNull().default(false),
    // «Avisar si está repetido» (06 design.md §10): se apaga desde el aviso o la ficha y se prende con cada copia propia nueva.
    warnDuplicate: boolean("warn_duplicate").notNull().default(true),
    // En minutos, como copy.playtime_minutes; vacío si no hay total a mano.
    playedMinutesManual: integer("played_minutes_manual"),
    estimatedHours: hoursColumn("estimated_hours"),
    endless: boolean("endless"),
    coverUrl: text("cover_url"),
    // La duración principal de HowLongToBeat que trajo IGN: no es una corrección, así que no va en estimated_hours.
    hltbHours: hoursColumn("hltb_hours"),
    review: text("review"),
    // Vacío y `[]` son «sin etiquetas»: un default `'{}'` pediría SQL en el default (07 design.md §3).
    tags: text("tags").array(),
    ...timestamps(),
  },
  (table) => [
    unique("library_game_user_catalog_unique").on(table.userId, table.catalogGameId),
    index("library_game_catalog_game_id_idx").on(table.catalogGameId),
    index("library_game_status_id_idx").on(table.statusId),
  ],
).enableRLS();
