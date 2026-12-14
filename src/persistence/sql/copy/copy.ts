import { date, index, integer, pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { COPY_KINDS, COPY_ORIGINS, LOST_REASONS } from "../../../model/copy/copy";
import { primaryId, timestamps } from "../columns";
import { libraryGame } from "../game/library-game";
import { store } from "../store/store";
import { subscription } from "../subscription/subscription";

export const copyKindEnum = pgEnum("copy_kind", COPY_KINDS);
export const lostReasonEnum = pgEnum("lost_reason", LOST_REASONS);
export const copyOriginEnum = pgEnum("copy_origin", COPY_ORIGINS);

export const copy = pgTable(
  "copy",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    // «Quitar de la biblioteca» depende de esta cascada.
    libraryGameId: uuid("library_game_id")
      .notNull()
      .references(() => libraryGame.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => store.id),
    kind: copyKindEnum("kind").notNull(),
    acquiredOn: date("acquired_on", { mode: "string" }),
    playtimeMinutes: integer("playtime_minutes"),
    familyOwner: text("family_owner"),
    // Vacío salvo en una copia Otro; el tope de 40 caracteres lo aplica el modelo.
    kindDetail: text("kind_detail"),
    lostAt: date("lost_at", { mode: "string" }),
    lostReason: lostReasonEnum("lost_reason"),
    // El ID del juego en su tienda: con la tienda, es lo que reconoce una copia al reimportar.
    storeGameId: text("store_game_id"),
    origin: copyOriginEnum("origin").notNull().default("manual"),
    // La cuenta de la tienda de donde vino (el SteamID64): al cambiar de cuenta, las copias de la otra no se tocan.
    storeAccountId: text("store_account_id"),
    // El día en que la sincronización dejó de verla en la cuenta; se vacía si vuelve a aparecer.
    missingSince: date("missing_since", { mode: "string" }),
    // Solo en una copia Suscripción (lo exige el modelo). Si la suscripción no está, la copia queda sin vincular.
    subscriptionId: uuid("subscription_id").references(() => subscription.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [
    index("copy_user_id_idx").on(table.userId),
    index("copy_library_game_id_idx").on(table.libraryGameId),
    index("copy_store_id_idx").on(table.storeId),
    index("copy_subscription_id_idx").on(table.subscriptionId),
    // Postgres no compara los vacíos: dos copias a mano de la misma tienda, sin ID en la tienda, no chocan.
    unique("copy_user_store_game_unique").on(table.userId, table.storeId, table.storeGameId),
  ],
).enableRLS();
