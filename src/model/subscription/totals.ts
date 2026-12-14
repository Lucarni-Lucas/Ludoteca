import { PREFERRED_CURRENCIES } from "@/model/game/currency";
import { compareText } from "@/model/game/sort";
import { dayNumber } from "@/shared/calendar-day";

import {
  isActive,
  type PrepaidSubscription,
  type RenewingSubscription,
  type Subscription,
} from "./subscription";

const CENTS_PER_UNIT = 100;

/** El total por mes de una moneda: lo que suman las que tienen precio, y cuántas no lo tienen. */
export type CurrencyTotal = Readonly<{
  currency: string;
  amount: number;
  count: number;
  missingPrices: number;
}>;

function activeRenewing(subscriptions: readonly Subscription[]): readonly RenewingSubscription[] {
  return subscriptions.filter((subscription): subscription is RenewingSubscription => subscription.kind === "renewing" && isActive(subscription));
}

function activePrepaid(subscriptions: readonly Subscription[]): readonly PrepaidSubscription[] {
  return subscriptions.filter((subscription): subscription is PrepaidSubscription => subscription.kind === "prepaid" && isActive(subscription));
}

function roundCents(amount: number): number {
  return Math.round(amount * CENTS_PER_UNIT) / CENTS_PER_UNIT;
}

function currencyRank(code: string): number {
  const index = PREFERRED_CURRENCIES.indexOf(code);
  return index === -1 ? PREFERRED_CURRENCIES.length : index;
}

function totalOf(currency: string, list: readonly RenewingSubscription[]): CurrencyTotal {
  const amount = list.reduce((sum, subscription) => sum + (subscription.price ?? 0) / subscription.periodMonths, 0);

  return {
    currency,
    amount: roundCents(amount),
    count: list.length,
    missingPrices: list.filter((subscription) => subscription.price === null).length,
  };
}

/**
 * Por moneda y sin convertir, de las activas que se renuevan: cada una suma su precio dividido los meses de su
 * período (spec «Total por mes en cada moneda»). ARS y USD primero, como en el selector de monedas.
 */
export function monthlyTotals(subscriptions: readonly Subscription[]): readonly CurrencyTotal[] {
  const byCurrency = Map.groupBy(activeRenewing(subscriptions), (subscription) => subscription.currency);

  return [...byCurrency.entries()]
    .map(([currency, list]) => totalOf(currency, list))
    .sort((a, b) => currencyRank(a.currency) - currencyRank(b.currency) || compareText(a.currency, b.currency));
}

function earliest<T extends Subscription>(list: readonly T[], dateOf: (subscription: T) => string): T | null {
  return list.reduce<T | null>((best, subscription) => {
    if (best === null) {
      return subscription;
    }

    const difference = dayNumber(dateOf(subscription)) - dayNumber(dateOf(best));
    return difference < 0 || (difference === 0 && compareText(subscription.name, best.name) < 0) ? subscription : best;
  }, null);
}

/** El cobro más cercano de las activas que se renuevan (spec «Tarjetas de resumen»). */
export function nextCharge(subscriptions: readonly Subscription[]): RenewingSubscription | null {
  return earliest(activeRenewing(subscriptions), (subscription) => subscription.nextChargeOn);
}

/** El vencimiento más cercano de las activas que no se renuevan. */
export function nextExpiry(subscriptions: readonly Subscription[]): PrepaidSubscription | null {
  return earliest(activePrepaid(subscriptions), (subscription) => subscription.expiresOn);
}
