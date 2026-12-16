import type { PrepaidProgress } from "./expiry";
import type { SubscriptionCopy, SubscriptionGame } from "./linking";
import type { PrepaidSubscription, RenewingSubscription, Subscription } from "./subscription";
import type { CurrencyTotal } from "./totals";

/** Un cobro o un vencimiento del resumen, con los días que faltan. */
export type UpcomingDate = Readonly<{ id: string; name: string; date: string; daysLeft: number }>;

export type RenewingView = Readonly<{ subscription: RenewingSubscription; games: readonly SubscriptionGame[] }>;

export type PrepaidView = Readonly<{
  subscription: PrepaidSubscription;
  games: readonly SubscriptionGame[];
  progress: PrepaidProgress;
}>;

export type EndedView = Readonly<{ subscription: Subscription; lostGames: number }>;

/** Todo lo que muestra Suscripciones, ya puesto al día (`09` design.md §5 a §7). */
export type SubscriptionsScreen = Readonly<{
  totals: readonly CurrencyTotal[];
  nextCharge: UpcomingDate | null;
  nextExpiry: UpcomingDate | null;
  /** El próximo vencimiento cae dentro de los días del aviso: la tarjeta va en ámbar. */
  nextExpirySoon: boolean;
  renewing: readonly RenewingView[];
  prepaid: readonly PrepaidView[];
  ended: readonly EndedView[];
  /** Las copias Suscripción vigentes y sin vincular: las que ofrece «Vincular juegos». */
  linkable: readonly SubscriptionCopy[];
  chargeNoticeDays: number;
}>;

/** Las activas, para «¿De qué suscripción?» en la ficha. */
export type SubscriptionOption = Readonly<{ id: string; name: string }>;
