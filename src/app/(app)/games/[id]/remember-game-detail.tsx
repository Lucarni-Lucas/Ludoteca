"use client";

import { useRememberGameDetail } from "@/hooks/use-remember-game-detail";
import type { JournalEntry } from "@/model/journal/journal-entry";

type RememberGameDetailProps = Readonly<{ gameId: string; journal: readonly JournalEntry[]; review: string | null }>;

/** No pinta nada: deja el diario y la reseña de la ficha guardados para verlos sin conexión (`08` design.md §7). */
export function RememberGameDetail(props: RememberGameDetailProps) {
  useRememberGameDetail(props);
  return null;
}
