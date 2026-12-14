import type { NoticeSettings } from "@/model/account/settings";
import {
  isActive,
  type PrepaidSubscription,
  type RenewingSubscription,
  type Subscription,
} from "@/model/subscription/subscription";
import { daysBetween } from "@/shared/calendar-day";

import { sentKey } from "./notice";

/** Un aviso de cobro o de vencimiento que corresponde mandar hoy, con su clave para no repetirlo. */
export type SubscriptionNotice =
  | Readonly<{
      kind: "charge";
      key: string;
      name: string;
      /** El día del cobro y cuántos días faltan («te cobra en 3 días»; 0 es «hoy»). */
      date: string;
      daysLeft: number;
      price: number | null;
      currency: string;
    }>
  | Readonly<{ kind: "expiry"; key: string; name: string; date: string; daysLeft: number }>;

/**
 * Corresponde desde el día que faltan los días configurados hasta la fecha misma: si el cron no corrió ese día,
 * sale al siguiente con los días que faltan de verdad (`09` design.md §8).
 */
function daysLeftInWindow(date: string, noticeDays: number, today: string): number | null {
  const daysLeft = daysBetween(today, date);
  return daysLeft >= 0 && daysLeft <= noticeDays ? daysLeft : null;
}

function chargeNotice(subscription: RenewingSubscription, noticeDays: number, today: string): SubscriptionNotice | null {
  const daysLeft = daysLeftInWindow(subscription.nextChargeOn, noticeDays, today);

  if (daysLeft === null) {
    return null;
  }

  return {
    kind: "charge",
    // La clave es el cobro y no el día: cambiar los días después de avisado no lo repite.
    key: `${subscription.id}:${subscription.nextChargeOn}`,
    name: subscription.name,
    date: subscription.nextChargeOn,
    daysLeft,
    price: subscription.price,
    currency: subscription.currency,
  };
}

function expiryNotice(subscription: PrepaidSubscription, noticeDays: number, today: string): SubscriptionNotice | null {
  const daysLeft = daysLeftInWindow(subscription.expiresOn, noticeDays, today);

  if (daysLeft === null) {
    return null;
  }

  return {
    kind: "expiry",
    key: `${subscription.id}:${subscription.expiresOn}`,
    name: subscription.name,
    date: subscription.expiresOn,
    daysLeft,
  };
}

function noticeFor(subscription: Subscription, settings: NoticeDays, today: string): SubscriptionNotice | null {
  return subscription.kind === "renewing"
    ? chargeNotice(subscription, settings.chargeNoticeDays, today)
    : expiryNotice(subscription, settings.expiryNoticeDays, today);
}

type NoticeDays = Pick<NoticeSettings, "chargeNoticeDays" | "expiryNoticeDays">;

/** Los avisos de cobro y vencimiento de hoy que todavía no salieron (spec «Aviso de cobro», «Aviso de vencimiento»). */
export function dueSubscriptionNotices(
  subscriptions: readonly Subscription[],
  settings: NoticeDays,
  today: string,
  alreadySent: ReadonlySet<string>,
): readonly SubscriptionNotice[] {
  return subscriptions
    .filter(isActive)
    .map((subscription) => noticeFor(subscription, settings, today))
    .filter((notice): notice is SubscriptionNotice => notice !== null && !alreadySent.has(sentKey(notice.kind, notice.key)));
}
