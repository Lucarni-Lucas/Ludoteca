import type { CopyKind, LostReason } from "@/model/copy/copy";
import { CopyNotLinkableError, CopyNotSubscriptionError } from "@/model/copy/errors";
import { compareText } from "@/model/game/sort";

/** Una copia Suscripción con su juego: lo que hace falta para vincular y para listar los juegos de una suscripción. */
export type SubscriptionCopy = Readonly<{
  copyId: string;
  gameId: string;
  gameTitle: string;
  storeName: string;
  kind: CopyKind;
  lostAt: string | null;
  lostReason: LostReason | null;
  subscriptionId: string | null;
}>;

export type SubscriptionGame = Readonly<{ gameId: string; title: string }>;

function byTitle(a: SubscriptionCopy, b: SubscriptionCopy): number {
  return compareText(a.gameTitle, b.gameTitle) || compareText(a.storeName, b.storeName);
}

function isLinkable(copy: SubscriptionCopy): boolean {
  return copy.kind === "subscription" && copy.lostAt === null && copy.subscriptionId === null;
}

/** Lo que ofrece «Vincular juegos»: copias Suscripción vigentes y sin vincular, por título (spec «Vincular varias»). */
export function linkableCopies(copies: readonly SubscriptionCopy[]): readonly SubscriptionCopy[] {
  return copies.filter(isLinkable).toSorted(byTitle);
}

/** Los juegos de una suscripción: los de sus copias vigentes, cada juego una vez, por título. */
export function subscriptionGames(copies: readonly SubscriptionCopy[], subscriptionId: string): readonly SubscriptionGame[] {
  const linked = copies.filter((copy) => copy.subscriptionId === subscriptionId && copy.lostAt === null).toSorted(byTitle);
  const games = new Map(linked.map((copy) => [copy.gameId, { gameId: copy.gameId, title: copy.gameTitle }]));
  return [...games.values()];
}

/** Desde la copia: solo una copia Suscripción tiene suscripción. Puede cambiar de una a otra. */
export function assertSubscriptionCopy(copy: Pick<SubscriptionCopy, "kind">): void {
  if (copy.kind !== "subscription") {
    throw new CopyNotSubscriptionError();
  }
}

/** Desde la suscripción: todas tienen que poder vincularse, o no se vincula ninguna. */
export function assertLinkable(copies: readonly SubscriptionCopy[]): void {
  copies.forEach(assertSubscriptionCopy);

  if (!copies.every(isLinkable)) {
    throw new CopyNotLinkableError();
  }
}
