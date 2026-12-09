import { date, index, numeric, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { primaryId, timestamps } from "../columns";
import { store } from "../store/store";
import { libraryGame } from "./library-game";

// numeric y no real, como las horas: 19.99 tiene que volver 19.99. 14 dígitos alcanzan para precios en pesos con inflación.
const PRICE_PRECISION = 14;
const PRICE_SCALE = 2;

/** Dónde vio el usuario un juego que no tiene. «Precio con moneda» lo exige el modelo, no la base. */
export const priceSeen = pgTable(
  "price_seen",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    // Lo anotado se va con el juego al quitarlo de la biblioteca.
    libraryGameId: uuid("library_game_id")
      .notNull()
      .references(() => libraryGame.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => store.id),
    url: text("url"),
    price: numeric("price", { precision: PRICE_PRECISION, scale: PRICE_SCALE, mode: "number" }),
    currency: text("currency"),
    seenOn: date("seen_on", { mode: "string" }).notNull(),
    ...timestamps(),
  },
  (table) => [
    index("price_seen_user_id_idx").on(table.userId),
    index("price_seen_library_game_id_idx").on(table.libraryGameId),
  ],
).enableRLS();
