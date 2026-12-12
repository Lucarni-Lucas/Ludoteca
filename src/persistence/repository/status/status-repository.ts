import { and, count, eq, isNull } from "drizzle-orm";

import { StatusNotFoundError } from "@/model/status/errors";
import type { NewStatus, StatusPosition } from "@/model/status/status-edit";
import type { DefaultStatus, Status } from "@/model/status/status";
import type { Database } from "@/persistence/db";
import { toNewStatusRow, toStatus } from "@/persistence/mapper/status/status-mapper";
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
  /** No borra la fila: los cambios de estado del diario lo siguen nombrando (`07` design.md §6). */
  markRemoved(userId: string, statusId: string): Promise<void>;
  countGames(userId: string, statusId: string): Promise<number>;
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

    markRemoved(userId, statusId) {
      return updateOwn(db, userId, statusId, { removedAt: new Date() });
    },

    async countGames(userId, statusId) {
      const [row] = await db
        .select({ games: count() })
        .from(libraryGame)
        .where(and(eq(libraryGame.userId, userId), eq(libraryGame.statusId, statusId)));
      return row?.games ?? 0;
    },
  };
}
