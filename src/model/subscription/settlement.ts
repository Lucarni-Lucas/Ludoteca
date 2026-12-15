import { settleCharge } from "./billing";
import { type EndPlan, type LinkedCopy, planEnd } from "./ending";
import { settleExpiry } from "./expiry";
import { isActive, type Subscription } from "./subscription";

/** Lo que cambia al poner al día a un usuario: cobros que avanzan y prepagas que vencieron (`09` design.md §5). */
export type SubscriptionSettlement = Readonly<{
  charges: readonly Readonly<{ id: string; nextChargeOn: string }>[];
  ends: readonly Readonly<{ id: string; plan: EndPlan }>[];
}>;

/** Alguna prepaga venció: hace falta leer sus copias para marcarlas. */
export function needsCopiesToSettle(subscriptions: readonly Subscription[], today: string): boolean {
  return subscriptions.some((subscription) => subscription.kind === "prepaid" && settleExpiry(subscription, today) !== null);
}

/** Lo que el cron o la pantalla escriben para que las suscripciones queden al día de hoy. */
export function planSettlement(
  subscriptions: readonly Subscription[],
  copies: readonly LinkedCopy[],
  today: string,
): SubscriptionSettlement {
  const active = subscriptions.filter(isActive);

  const charges = active.flatMap((subscription) => {
    if (subscription.kind !== "renewing") {
      return [];
    }

    const nextChargeOn = settleCharge(subscription, today);
    return nextChargeOn === subscription.nextChargeOn ? [] : [{ id: subscription.id, nextChargeOn }];
  });

  const ends = active.flatMap((subscription) => {
    const endedOn = subscription.kind === "prepaid" ? settleExpiry(subscription, today) : null;
    return endedOn === null ? [] : [{ id: subscription.id, plan: planEnd(subscription, copies, endedOn) }];
  });

  return { charges, ends };
}

export function isSettled(settlement: SubscriptionSettlement): boolean {
  return settlement.charges.length === 0 && settlement.ends.length === 0;
}
