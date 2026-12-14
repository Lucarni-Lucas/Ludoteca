import { boolean, date, index, integer, pgTable, smallint, text, uuid } from "drizzle-orm/pg-core";

import { priceColumn, primaryId, timestamps } from "../columns";

/**
 * Las que se renuevan y las que no, en una tabla: comparten nombre, historial y copias. Qué campos exige cada clase
 * lo dice el modelo, como «precio con moneda» en `price_seen` (`09` design.md §4).
 */
export const subscription = pgTable(
  "subscription",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    name: text("name").notNull(),
    // Solo en las que no se renuevan: «1 año pagado una vez».
    description: text("description"),
    renews: boolean("renews").notNull(),
    // El precio final que se cobra, con impuestos; vacío es «sin cargar».
    price: priceColumn("price"),
    currency: text("currency"),
    // Cada cuánto se cobra, en meses: 1, 3, 6 o 12.
    periodMonths: integer("period_months"),
    nextChargeOn: date("next_charge_on", { mode: "string" }),
    // El día del mes en que cobra: sin él, un cobro del 31 quedaría en 28 después de febrero.
    billingDay: smallint("billing_day"),
    startedOn: date("started_on", { mode: "string" }).notNull(),
    expiresOn: date("expires_on", { mode: "string" }),
    // Vacío mientras sigue; con fecha, está en «Terminadas».
    endedOn: date("ended_on", { mode: "string" }),
    ...timestamps(),
  },
  (table) => [index("subscription_user_id_idx").on(table.userId)],
).enableRLS();
