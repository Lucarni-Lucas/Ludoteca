import { and, eq, inArray } from "drizzle-orm";

import { type AddedCopy, rearmedGameIds } from "@/model/copy/duplicate";
import type { Database } from "@/persistence/db";
import { libraryGame } from "@/persistence/sql/game/library-game";

/**
 * Prende otra vez «Avisar si está repetido» en los juegos que recibieron una copia propia (`06` design.md §10).
 * Recibe solo las copias que de verdad entraron (`returning`), y corre en la transacción de quien las insertó.
 */
export async function rearmDuplicateWarning(tx: Database, userId: string, added: readonly AddedCopy[]): Promise<void> {
  const gameIds = rearmedGameIds(added);

  if (gameIds.length === 0) {
    return;
  }

  await tx
    .update(libraryGame)
    .set({ warnDuplicate: true })
    .where(and(eq(libraryGame.userId, userId), inArray(libraryGame.id, [...gameIds]), eq(libraryGame.warnDuplicate, false)));
}
