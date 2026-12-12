import { normalizeText } from "@/model/game/normalize-text";

import { ReasonNameRequiredError, ReasonNameTakenError, ReasonNameTooLongError } from "./errors";

export const MAX_REASON_NAME_LENGTH = 30;

/** Un motivo para dejar un juego. `systemKey` marca los de fábrica, como en los estados. */
export type Reason = Readonly<{
  id: string;
  name: string;
  position: number;
  systemKey: string | null;
}>;

export type NewReason = Omit<Reason, "id">;

/**
 * Los nombres en español son la marca de «no lo renombró», no texto para mostrar: lo que se ve sale del catálogo,
 * en `reasons.defaults.<system_key>` (`07` design.md §7).
 */
export const DEFAULT_REASONS: readonly NewReason[] = [
  { name: "Me aburrió", position: 1, systemKey: "bored" },
  { name: "Muy difícil", position: 2, systemKey: "too_hard" },
  { name: "Problemas técnicos", position: 3, systemKey: "technical" },
  { name: "Me falta tiempo", position: 4, systemKey: "no_time" },
  { name: "Lo retomo después", position: 5, systemKey: "later" },
  { name: "Sin gente para jugar", position: 6, systemKey: "no_people" },
];

/** El nombre sin espacios en los bordes, entre 1 y 30 caracteres y sin repetir el de otro motivo vigente. */
export function validateReasonName(reasons: readonly Reason[], name: string, ownId?: string): string {
  const trimmed = name.trim();

  if (trimmed === "") {
    throw new ReasonNameRequiredError();
  }

  if (trimmed.length > MAX_REASON_NAME_LENGTH) {
    throw new ReasonNameTooLongError({ max: MAX_REASON_NAME_LENGTH });
  }

  const wanted = normalizeText(trimmed);

  if (reasons.some((reason) => reason.id !== ownId && normalizeText(reason.name) === wanted)) {
    throw new ReasonNameTakenError();
  }

  return trimmed;
}

/** Va al final de la lista, sin `system_key`. */
export function planNewReason(reasons: readonly Reason[], name: string): NewReason {
  const valid = validateReasonName(reasons, name);
  const last = Math.max(0, ...reasons.map((reason) => reason.position));
  return { name: valid, position: last + 1, systemKey: null };
}

/** Un motivo de fábrica que conserva su nombre se muestra en el idioma elegido; cualquier otro, tal cual. */
export function hasDefaultReasonName(reason: Pick<Reason, "name" | "systemKey">): boolean {
  const original = DEFAULT_REASONS.find((value) => value.systemKey === reason.systemKey);
  return reason.systemKey !== null && original?.name === reason.name;
}

export function sortReasons(reasons: readonly Reason[]): readonly Reason[] {
  return reasons.toSorted((a, b) => a.position - b.position);
}
