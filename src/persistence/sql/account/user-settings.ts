import { boolean, integer, pgEnum, pgTable, uuid } from "drizzle-orm/pg-core";

import { LOCALES } from "../../../model/account/locale";
import {
  DEFAULT_CHARGE_NOTICE_DAYS,
  DEFAULT_EXPIRY_NOTICE_DAYS,
  DEFAULT_NOTIFY_EPIC_FREE,
  DEFAULT_WARN_BEFORE_ADDING_OWNED,
} from "../../../model/account/settings";
import { primaryId, timestamps } from "../columns";

export const appLocaleEnum = pgEnum("app_locale", LOCALES);

/** Sin fila, todo vale por defecto: no se crea al ingresar. `locale` vacío es «nunca eligió». */
export const userSettings = pgTable("user_settings", {
  id: primaryId(),
  userId: uuid("user_id").notNull().unique(),
  locale: appLocaleEnum("locale"),
  showScoreLabel: boolean("show_score_label").notNull().default(false),
  // Ajustes › Avisos (`09`): las filas que ya existían quedan con los valores de fábrica.
  chargeNoticeDays: integer("charge_notice_days").notNull().default(DEFAULT_CHARGE_NOTICE_DAYS),
  expiryNoticeDays: integer("expiry_notice_days").notNull().default(DEFAULT_EXPIRY_NOTICE_DAYS),
  warnBeforeAddingOwned: boolean("warn_before_adding_owned").notNull().default(DEFAULT_WARN_BEFORE_ADDING_OWNED),
  notifyEpicFree: boolean("notify_epic_free").notNull().default(DEFAULT_NOTIFY_EPIC_FREE),
  ...timestamps(),
}).enableRLS();
