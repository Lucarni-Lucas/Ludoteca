import { pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { NOTICE_KINDS } from "../../../model/notification/notice";
import { primaryId, timestamps } from "../columns";

export const noticeKindEnum = pgEnum("notice_kind", NOTICE_KINDS);

/** Lo ya avisado. La única hace que un aviso salga una sola vez aunque el cron corra dos veces (`09` design.md §8). */
export const notificationLog = pgTable(
  "notification_log",
  {
    id: primaryId(),
    userId: uuid("user_id").notNull(),
    kind: noticeKindEnum("kind").notNull(),
    noticeKey: text("notice_key").notNull(),
    ...timestamps(),
  },
  (table) => [unique("notification_log_user_kind_key_unique").on(table.userId, table.kind, table.noticeKey)],
).enableRLS();
