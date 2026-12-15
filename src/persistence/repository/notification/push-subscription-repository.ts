import { and, asc, count, eq } from "drizzle-orm";

import type { PushDevice } from "@/model/notification/push";
import type { Database } from "@/persistence/db";
import { toPushDevice } from "@/persistence/mapper/notification/push-subscription-mapper";
import { pushSubscription } from "@/persistence/sql/notification/push-subscription";

export type PushSubscriptionRepository = Readonly<{
  /** Un mismo dispositivo guardado de nuevo (el navegador renovó sus claves) actualiza su fila. */
  save(userId: string, device: PushDevice): Promise<void>;
  /** Devuelve si había una fila para borrar. */
  remove(userId: string, endpoint: string): Promise<boolean>;
  findByEndpoint(userId: string, endpoint: string): Promise<PushDevice | null>;
  listByUser(userId: string): Promise<readonly PushDevice[]>;
  countByUser(userId: string): Promise<number>;
  /**
   * Los usuarios con algún dispositivo, de **todos**. No filtra por usuario: la usa solo el cron, que no tiene sesión,
   * y devuelve nada más que los ids (`09` design.md §11).
   */
  listUsersWithDevices(): Promise<readonly string[]>;
}>;

function ownDevice(userId: string, endpoint: string) {
  return and(eq(pushSubscription.userId, userId), eq(pushSubscription.endpoint, endpoint));
}

export function createPushSubscriptionRepository(db: Database): PushSubscriptionRepository {
  return {
    async save(userId, device) {
      await db
        .insert(pushSubscription)
        .values({ userId, ...device })
        .onConflictDoUpdate({
          target: [pushSubscription.userId, pushSubscription.endpoint],
          set: { p256dh: device.p256dh, auth: device.auth, updatedAt: new Date() },
        });
    },

    async remove(userId, endpoint) {
      const removed = await db.delete(pushSubscription).where(ownDevice(userId, endpoint)).returning({ id: pushSubscription.id });
      return removed.length > 0;
    },

    async findByEndpoint(userId, endpoint) {
      const [row] = await db.select().from(pushSubscription).where(ownDevice(userId, endpoint)).limit(1);
      return row ? toPushDevice(row) : null;
    },

    async listByUser(userId) {
      const rows = await db
        .select()
        .from(pushSubscription)
        .where(eq(pushSubscription.userId, userId))
        .orderBy(asc(pushSubscription.createdAt));
      return rows.map(toPushDevice);
    },

    async countByUser(userId) {
      const [row] = await db.select({ total: count() }).from(pushSubscription).where(eq(pushSubscription.userId, userId));
      return row?.total ?? 0;
    },

    async listUsersWithDevices() {
      const rows = await db.selectDistinct({ userId: pushSubscription.userId }).from(pushSubscription);
      return rows.map((row) => row.userId);
    },
  };
}
