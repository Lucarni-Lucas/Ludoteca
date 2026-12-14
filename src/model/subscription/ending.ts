import type { LostReason } from "@/model/copy/copy";
import { dayNumber } from "@/shared/calendar-day";

import { ReactivationDateNotFutureError, SubscriptionNotActiveError, SubscriptionNotEndedError } from "./errors";
import type { Subscription } from "./subscription";

/** Una copia vinculada a una suscripción, con lo que dice su marca de «Ya no lo tengo». */
export type LinkedCopy = Readonly<{
  copyId: string;
  gameId: string;
  subscriptionId: string | null;
  lostAt: string | null;
  lostReason: LostReason | null;
}>;

const ENDED_REASON: LostReason = "subscription_ended";

export type EndPlan = Readonly<{ endedOn: string; lostCopyIds: readonly string[] }>;

/**
 * Terminar marca las copias vinculadas y vigentes con «Terminó la suscripción» y la fecha del fin. Una copia ya
 * marcada, por ejemplo con «Salió del catálogo», queda como está (spec `copias`).
 */
export function planEnd(subscription: Subscription, copies: readonly LinkedCopy[], endedOn: string): EndPlan {
  if (subscription.endedOn !== null) {
    throw new SubscriptionNotActiveError();
  }

  const lostCopyIds = copies
    .filter((copy) => copy.subscriptionId === subscription.id && copy.lostAt === null)
    .map((copy) => copy.copyId);

  return { endedOn, lostCopyIds };
}

/** Las que marcó el fin: motivo «Terminó la suscripción» y la fecha del fin. Una marcada a mano otro día no cuenta. */
export function copiesMarkedByEnd(subscription: Subscription, copies: readonly LinkedCopy[]): readonly LinkedCopy[] {
  return copies.filter(
    (copy) =>
      copy.subscriptionId === subscription.id && copy.lostReason === ENDED_REASON && copy.lostAt === subscription.endedOn,
  );
}

/** «1 juego que ya no tenés»: los juegos de las copias que marcó el fin, cada juego una vez. */
export function gamesLostByEnd(subscription: Subscription, copies: readonly LinkedCopy[]): number {
  return new Set(copiesMarkedByEnd(subscription, copies).map((copy) => copy.gameId)).size;
}

export type ReactivationPlan = Readonly<{
  recoveredCopyIds: readonly string[];
  /** Solo en una que no se renueva: el vencimiento nuevo. */
  expiresOn: string | null;
}>;

/**
 * Reactivar devuelve solo las copias que marcó el fin (spec «Volver a Game Pass»). Una que no se renueva pide una
 * fecha nueva posterior a hoy: si no, volvería a terminar sola al día siguiente.
 */
export function planReactivation(
  subscription: Subscription,
  copies: readonly LinkedCopy[],
  newExpiresOn: string | null,
  today: string,
): ReactivationPlan {
  if (subscription.endedOn === null) {
    throw new SubscriptionNotEndedError();
  }

  const recoveredCopyIds = copiesMarkedByEnd(subscription, copies).map((copy) => copy.copyId);

  if (subscription.kind === "renewing") {
    return { recoveredCopyIds, expiresOn: null };
  }

  if (newExpiresOn === null || dayNumber(newExpiresOn) <= dayNumber(today)) {
    throw new ReactivationDateNotFutureError();
  }

  return { recoveredCopyIds, expiresOn: newExpiresOn };
}
