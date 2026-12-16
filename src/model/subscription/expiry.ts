import { daysBetween, dayNumber } from "@/shared/calendar-day";

import type { PrepaidSubscription } from "./subscription";

/** Cuánto le queda a una que no se renueva: los días y la parte de la barra que falta, de 0 a 1. */
export type PrepaidProgress = Readonly<{
  daysLeft: number;
  remaining: number;
  /** «Vence pronto»: faltan tantos días como los del aviso de vencimiento o menos. */
  soon: boolean;
}>;

function clampRatio(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** La barra es lo que queda sobre el total, como en el diseño: 70 días de un año es el 19 %. */
export function prepaidProgress(
  subscription: Pick<PrepaidSubscription, "startedOn" | "expiresOn">,
  today: string,
  expiryNoticeDays: number,
): PrepaidProgress {
  const daysLeft = Math.max(0, daysBetween(today, subscription.expiresOn));
  const total = daysBetween(subscription.startedOn, subscription.expiresOn);

  return {
    daysLeft,
    remaining: total > 0 ? clampRatio(daysLeft / total) : 0,
    soon: daysLeft <= expiryNoticeDays,
  };
}

/**
 * El día en que termina sola una que no se renueva: el de su vencimiento, una vez que pasó. Vence el 22 nov quiere
 * decir que se usa todo ese día, así que el 22 sigue activa.
 */
export function settleExpiry(
  subscription: Pick<PrepaidSubscription, "expiresOn" | "endedOn">,
  today: string,
): string | null {
  if (subscription.endedOn !== null || dayNumber(today) <= dayNumber(subscription.expiresOn)) {
    return null;
  }

  return subscription.expiresOn;
}
