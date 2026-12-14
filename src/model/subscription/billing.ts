import { addMonths, dayNumber } from "@/shared/calendar-day";

import type { RenewingSubscription } from "./subscription";

/**
 * El próximo cobro después de que pasó la fecha: avanza de a un período hasta hoy o después, volviendo al día en que
 * cobra (spec «Pasó el cobro»). El mismo día del cobro todavía no cambia.
 */
export function settleCharge(
  subscription: Pick<RenewingSubscription, "nextChargeOn" | "periodMonths" | "billingDay">,
  today: string,
): string {
  let next = subscription.nextChargeOn;

  while (dayNumber(next) < dayNumber(today)) {
    next = addMonths(next, subscription.periodMonths, subscription.billingDay);
  }

  return next;
}
