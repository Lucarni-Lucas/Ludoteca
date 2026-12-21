export const COPY_KINDS = ["purchased", "free", "subscription", "family", "physical", "other"] as const;
/** En el orden en que se ofrecen; «Salió del catálogo» es de una suscripción que sigue (`09`). */
export const LOST_REASONS = ["left_family", "subscription_ended", "left_catalog", "sold", "other"] as const;
/** Cómo llegó la copia: cargada a mano, por una importación o por la sincronización de una tienda (`05`). */
export const COPY_ORIGINS = ["manual", "import", "sync"] as const;

export type CopyKind = (typeof COPY_KINDS)[number];
export type LostReason = (typeof LOST_REASONS)[number];
export type CopyOrigin = (typeof COPY_ORIGINS)[number];

const OWN_COPY_KINDS: readonly CopyKind[] = ["purchased", "free", "physical", "other"];

/** El tope es del modelo y no de la columna, igual que el resto de los textos. */
export const MAX_KIND_DETAIL_LENGTH = 40;

export type Copy = Readonly<{
  id: string;
  storeId: string;
  storeName: string;
  kind: CopyKind;
  acquiredOn: string | null;
  playtimeMinutes: number | null;
  familyOwner: string | null;
  /** Solo lo tiene una copia Otro a la que se le escribió qué es («Regalo»). */
  kindDetail?: string;
  lostAt: string | null;
  lostReason: LostReason | null;
  /** Solo lo tiene una copia Suscripción vinculada a una suscripción del usuario (`09` design.md §7). */
  subscriptionId?: string;
}>;

/** Comprado, Gratis, Físico y Otro son copias propias: una Suscripción o una Familia se pueden perder sin comprar nada. */
export function isOwnCopyKind(kind: CopyKind): boolean {
  return OWN_COPY_KINDS.includes(kind);
}

export function isLost(copy: Pick<Copy, "lostAt">): boolean {
  return copy.lostAt !== null;
}

function otherDetail(copy: Pick<Copy, "kind" | "kindDetail">): string | null {
  return copy.kind === "other" && copy.kindDetail ? copy.kindDetail : null;
}

/** Lo que muestra la tarjeta: la tienda y, salvo en Comprado, el tipo o el detalle de una copia Otro. */
export type CopyCardParts = Readonly<{
  store: string;
  kind: CopyKind | null;
  /** En la tarjeta, el detalle de una copia Otro dice más que la palabra «Otro». */
  detail: string | null;
}>;

export function copyCardParts(copy: Pick<Copy, "kind" | "storeName" | "kindDetail">): CopyCardParts {
  if (copy.kind === "purchased") {
    return { store: copy.storeName, kind: null, detail: null };
  }

  return { store: copy.storeName, kind: copy.kind, detail: otherDetail(copy) };
}

/** Cómo tenés un juego, en un solo renglón de la tarjeta: cuentan solo las copias vigentes (`10b1` design.md §6). */
export type CopySummary =
  | Readonly<{ type: "none" }>
  | Readonly<{ type: "lost" }>
  | Readonly<{ type: "store"; store: string }>
  | Readonly<{ type: "count"; count: number }>;

export function summarizeCopies(copies: readonly Pick<Copy, "storeName" | "lostAt">[]): CopySummary {
  const current = copies.filter((copy) => !isLost(copy));
  const [first] = current;

  if (first === undefined) {
    return { type: copies.length > 0 ? "lost" : "none" };
  }

  return current.length > 1 ? { type: "count", count: current.length } : { type: "store", store: first.storeName };
}

/** Lo que se agrega al tipo en la ficha: de quién es la copia Familia, el detalle de Otro o que ya no la tenés. */
export type CopyDetailExtra =
  | Readonly<{ type: "familyOwner"; owner: string }>
  | Readonly<{ type: "detail"; detail: string }>
  | Readonly<{ type: "lost" }>;

export type CopyDetailParts = Readonly<{ kind: CopyKind; extra: CopyDetailExtra | null }>;

function detailExtra(copy: Pick<Copy, "kind" | "familyOwner" | "kindDetail" | "lostAt">): CopyDetailExtra | null {
  if (isLost(copy)) {
    return { type: "lost" };
  }

  if (copy.kind === "family" && copy.familyOwner) {
    return { type: "familyOwner", owner: copy.familyOwner };
  }

  const detail = otherDetail(copy);
  return detail ? { type: "detail", detail } : null;
}

export function copyDetailParts(copy: Pick<Copy, "kind" | "familyOwner" | "kindDetail" | "lostAt">): CopyDetailParts {
  return { kind: copy.kind, extra: detailExtra(copy) };
}

export type LostMark = Readonly<{ lostAt: string; lostReason: LostReason }>;

export const NO_LOST_MARK = { lostAt: null, lostReason: null } as const;

/** La marca solo agrega fecha y motivo: el tipo, el detalle y la fecha original quedan como estaban. */
export function markCopyLost(lostAt: string, lostReason: LostReason): LostMark {
  return { lostAt, lostReason };
}
