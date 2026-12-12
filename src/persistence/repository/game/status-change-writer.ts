import { and, eq } from "drizzle-orm";

import { GameNotFoundError } from "@/model/game/errors";
import type { MarksUpdate } from "@/model/game/game-status";
import type { StatusChangePlan } from "@/model/status/status";
import type { Database } from "@/persistence/db";
import { libraryGame } from "@/persistence/sql/game/library-game";
import { journalEntry } from "@/persistence/sql/journal/journal-entry";

/**
 * El estado y su registro se escriben juntos, siempre dentro de la transacción de quien llama.
 * Compartir la transacción entre repositorios obligaría al servicio a conocer Drizzle.
 */
export async function writeStatusChange(
  tx: Database,
  userId: string,
  gameId: string,
  plan: StatusChangePlan,
): Promise<void> {
  const updated = await tx
    .update(libraryGame)
    .set({ statusId: plan.statusId, statusSince: plan.statusSince })
    .where(and(eq(libraryGame.id, gameId), eq(libraryGame.userId, userId)))
    .returning({ id: libraryGame.id });

  if (updated.length === 0) {
    throw new GameNotFoundError();
  }

  await tx.insert(journalEntry).values({
    userId,
    libraryGameId: gameId,
    kind: "status_change",
    ...plan.entry,
  });
}

/**
 * El cambio de estado de un juego con sus marcas, como lo decidió `planGameStatusChange`. Lo usan cambiar el estado
 * de un juego y borrar un estado con juegos (`07` design.md §6), dentro de la transacción de quien llama.
 */
export async function writeGameStatusChange(
  tx: Database,
  userId: string,
  gameId: string,
  change: Readonly<{ plan: StatusChangePlan | null; marks?: MarksUpdate | null }>,
): Promise<void> {
  if (change.plan) {
    await writeStatusChange(tx, userId, gameId, change.plan);
  }

  if (change.marks) {
    const updated = await tx
      .update(libraryGame)
      .set(change.marks)
      .where(and(eq(libraryGame.id, gameId), eq(libraryGame.userId, userId)))
      .returning({ id: libraryGame.id });

    if (updated.length === 0) {
      throw new GameNotFoundError();
    }
  }
}
