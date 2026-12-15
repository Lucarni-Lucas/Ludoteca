import type { PushDevice } from "@/model/notification/push";
import type { pushSubscription } from "@/persistence/sql/notification/push-subscription";

export function toPushDevice(row: Pick<typeof pushSubscription.$inferSelect, "endpoint" | "p256dh" | "auth">): PushDevice {
  return { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth };
}
