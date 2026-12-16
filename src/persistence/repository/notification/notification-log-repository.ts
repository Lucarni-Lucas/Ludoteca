import { eq } from "drizzle-orm";

import { type NoticeKind, sentKey } from "@/model/notification/notice";
import type { Database } from "@/persistence/db";
import { notificationLog } from "@/persistence/sql/notification/notification-log";

export type NotificationLogRepository = Readonly<{
  /** Lo ya avisado al usuario, como `sentKey`. */
  listSentKeys(userId: string): Promise<ReadonlySet<string>>;
  /**
   * Anota un aviso antes de mandarlo. Devuelve `false` si ya estaba: otra corrida lo mandó, y no se repite
   * (`09` design.md §8). La única de la tabla lo garantiza aunque dos corridas lleguen a la vez.
   */
  claim(userId: string, kind: NoticeKind, key: string): Promise<boolean>;
}>;

export function createNotificationLogRepository(db: Database): NotificationLogRepository {
  return {
    async listSentKeys(userId) {
      const rows = await db
        .select({ kind: notificationLog.kind, key: notificationLog.noticeKey })
        .from(notificationLog)
        .where(eq(notificationLog.userId, userId));
      return new Set(rows.map((row) => sentKey(row.kind, row.key)));
    },

    async claim(userId, kind, key) {
      const inserted = await db
        .insert(notificationLog)
        .values({ userId, kind, noticeKey: key })
        .onConflictDoNothing()
        .returning({ id: notificationLog.id });
      return inserted.length > 0;
    },
  };
}
