import { and, count, eq, isNull } from "drizzle-orm";

import { StatusInUseError, StatusNotFoundError } from "@/model/status/errors";
import type { GameMove, NewStatus, StatusPosition } from "@/model/status/status-edit";
import type { DefaultStatus, Status } from "@/model/status/status";
import type { Database } from "@/persistence/db";
import { toNewStatusRow, toStatus } from "@/persistence/mapper/status/status-mapper";
import { writeGameStatusChange } from "@/persistence/repository/game/status-change-writer";
import { libraryGame } from "@/persistence/sql/game/library-game";
import { status } from "@/persistence/sql/status/status";

export type StatusRepository = Readonly<{
  /** Los vigentes: un estado borrado ya no se ofrece ni se muestra en Ajustes. */
  listByUser(userId: string): Promise<readonly Status[]>;
  findById(userId: string, statusId: string): Promise<Status | null>;
  insertDefaults(userId: string, defaults: readonly DefaultStatus[]): Promise<void>;
  insert(userId: string, value: NewStatus): Promise<Status>;
  rename(userId: string, statusId: string, name: string): Promise<void>;
  /** Todas juntas: si una no es del usuario, no se guarda ninguna. */
  savePositions(userId: string, positions: readonly StatusPosition[]): Promise<void>;
  setActive(userId: string, statusId: string, active: boolean): Promise<void>;
  /**
   * Pasa los juegos y después borra, todo junto (`07` design.md §6). No borra la fila: los cambios de estado del
   * diario lo siguen nombrando. Si al final le queda algún juego, no se guarda nada.
   */
  markRemoved(userId: string, statusId: string, moves?: readonly GameMove[]): Promise<void>;
  /** Cuántos juegos tiene cada estado; uno sin juegos no aparece. */
  countGamesByStatus(userId: string): Promise<ReadonlyMap<string, number>>;
}>;

function ownCurrent(userId: string, statusId: string) {
  return and(eq(status.id, statusId), eq(status.userId, userId), isNull(status.removedAt));
}

async function updateOwn(db: Database, userId: string, statusId: string, values: Partial<typeof status.$inferInsert>) {
  const updated = await db.update(status).set(values).where(ownCurrent(userId, statusId)).returning({ id: status.id });

  if (updated.length === 0) {
    throw new StatusNotFoundError();
  }
}

export function createStatusRepository(db: Database): StatusRepository {
  return {
    async listByUser(userId) {
      const rows = await db
        .select()
        .from(status)
        .where(and(eq(status.userId, userId), isNull(status.removedAt)));
      return rows.map(toStatus);
    },

    async findById(userId, statusId) {
      const [row] = await db.select().from(status).where(ownCurrent(userId, statusId)).limit(1);
      return row ? toStatus(row) : null;
    },

    async insertDefaults(userId, defaults) {
      // Dos pedidos simultáneos del mismo usuario nuevo no pueden duplicar los estados.
      await db
        .insert(status)
        .values(defaults.map((value) => toNewStatusRow(userId, value)))
        .onConflictDoNothing();
    },

    async insert(userId, value) {
      const [row] = await db.insert(status).values(toNewStatusRow(userId, value)).returning();
      return toStatus(row);
    },

    rename(userId, statusId, name) {
      return updateOwn(db, userId, statusId, { name });
    },

    savePositions(userId, positions) {
      return db.transaction(async (tx) => {
        for (const { id, position } of positions) {
          await updateOwn(tx, userId, id, { position });
        }
      });
    },

    setActive(userId, statusId, active) {
      return updateOwn(db, userId, statusId, { active });
    },

    markRemoved(userId, statusId, moves = []) {
      return db.transaction(async (tx) => {
        for (const { gameId, ...change } of moves) {
          await writeGameStatusChange(tx, userId, gameId, change);
        }

        const [left] = await tx
          .select({ games: count() })
          .from(libraryGame)
          .where(and(eq(libraryGame.userId, userId), eq(libraryGame.statusId, statusId)));

        // Un juego que entró al estado después de contar sus juegos: no se borra nada.
        if (left && left.games > 0) {
          throw new StatusInUseError({ count: left.games });
        }

        await updateOwn(tx, userId, statusId, { removedAt: new Date() });
      });
    },

    async countGamesByStatus(userId) {
      const rows = await db
        .select({ statusId: libraryGame.statusId, games: count() })
        .from(libraryGame)
        .where(eq(libraryGame.userId, userId))
        .groupBy(libraryGame.statusId);
      return new Map(rows.map(({ statusId, games }) => [statusId, games]));
    },
  };
}
