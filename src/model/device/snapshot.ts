import type { Locale } from "@/model/account/locale";
import type { LibraryGame } from "@/model/game/library-game";
import type { JournalEntry } from "@/model/journal/journal-entry";
import type { StatusGroupView } from "@/model/status/status";

/** Cambia cuando cambia la forma de la copia: una guardada por un deploy anterior se ignora (`08` design.md §6). */
export const SNAPSHOT_VERSION = 1;

/** La copia de la biblioteca en el dispositivo, con una sola fecha: la que dice el aviso de arriba. */
export type OfflineSnapshot = Readonly<{
  version: number;
  userId: string;
  /** ISO 8601, del reloj del servidor. */
  savedAt: string;
  locale: Locale;
  avatarInitial: string;
  showScoreLabel: boolean;
  statusGroups: readonly StatusGroupView[];
  games: readonly LibraryGame[];
}>;

/** El diario y la reseña de una ficha abierta con conexión (`08` design.md §7). */
export type GameDetail = Readonly<{
  gameId: string;
  journal: readonly JournalEntry[];
  review: string | null;
  savedAt: string;
}>;

/** Arma la copia con la versión de este deploy. */
export function newSnapshot(data: Omit<OfflineSnapshot, "version">): OfflineSnapshot {
  return { version: SNAPSHOT_VERSION, ...data };
}

/** La copia guardada, si es de esta versión; si no, como si no existiera. */
export function usableSnapshot(snapshot: OfflineSnapshot | null | undefined): OfflineSnapshot | null {
  return snapshot?.version === SNAPSHOT_VERSION ? snapshot : null;
}

/** Una copia de otra cuenta reemplaza todo lo guardado, fichas incluidas. */
export function ownerChanged(saved: Pick<OfflineSnapshot, "userId"> | null, incoming: Pick<OfflineSnapshot, "userId">): boolean {
  return saved !== null && saved.userId !== incoming.userId;
}
