import { type Copy, isLost, isOwnCopyKind } from "./copy";

/** En el orden de la spec: gana el primero que corresponde. */
export const OWNERSHIP_VERDICTS = ["owned", "family", "subscription", "lost", "none"] as const;

export type OwnershipVerdictKind = (typeof OWNERSHIP_VERDICTS)[number];

/** El veredicto y la copia que lo justifica: de ahí sale la tienda de la nota. */
export type OwnershipVerdict =
  | Readonly<{ kind: Exclude<OwnershipVerdictKind, "none">; copy: Copy }>
  | Readonly<{ kind: "none" }>;

type OwnershipCopy = Pick<Copy, "kind" | "lostAt">;

function isCurrentOwn(copy: OwnershipCopy): boolean {
  return !isLost(copy) && isOwnCopyKind(copy.kind);
}

/** Propio: alguna copia vigente de tipo Comprado, Gratis, Físico u Otro. */
export function isOwned(copies: readonly OwnershipCopy[]): boolean {
  return copies.some(isCurrentOwn);
}

function currentOfKind(copies: readonly Copy[], kind: "family" | "subscription"): Copy | undefined {
  return copies.find((copy) => !isLost(copy) && copy.kind === kind);
}

/** La última que perdió: con la fecha más nueva; si empatan, la que aparece después. */
function lastLost(copies: readonly Copy[]): Copy | undefined {
  return copies.reduce<Copy | undefined>((latest, copy) => {
    if (!isLost(copy)) {
      return latest;
    }

    return latest?.lostAt && latest.lostAt > (copy.lostAt ?? "") ? latest : copy;
  }, undefined);
}

export function ownershipVerdict(copies: readonly Copy[]): OwnershipVerdict {
  const own = copies.find(isCurrentOwn);
  if (own) {
    return { kind: "owned", copy: own };
  }

  const family = currentOfKind(copies, "family");
  if (family) {
    return { kind: "family", copy: family };
  }

  const subscription = currentOfKind(copies, "subscription");
  if (subscription) {
    return { kind: "subscription", copy: subscription };
  }

  const lost = lastLost(copies);
  return lost ? { kind: "lost", copy: lost } : { kind: "none" };
}
