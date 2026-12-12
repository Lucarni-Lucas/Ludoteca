import { and, asc, eq, inArray, isNull } from "drizzle-orm";

import { ReasonNotFoundError } from "@/model/status/errors";
import type { NewReason, Reason } from "@/model/status/reason";
import type { Database } from "@/persistence/db";
import { toNewReasonRow, toReason } from "@/persistence/mapper/status/reason-mapper";
import { reason } from "@/persistence/sql/status/reason";

export type ReasonRepository = Readonly<{
  /** Los vigentes, en orden. */
  listByUser(userId: string): Promise<readonly Reason[]>;
  /** Si el usuario ya tuvo alguno (también quitado): así los de fábrica se crean una sola vez. */
  hasAny(userId: string): Promise<boolean>;
  insertDefaults(userId: string, defaults: readonly NewReason[]): Promise<void>;
  insert(userId: string, value: NewReason): Promise<Reason>;
  rename(userId: string, reasonId: string, name: string): Promise<void>;
  /** No borra la fila: el diario sigue nombrando el motivo donde ya se usó. */
  markRemoved(userId: string, reasonId: string): Promise<void>;
  /** Los ids pedidos que son motivos vigentes del usuario. */
  findCurrentIds(userId: string, reasonIds: readonly string[]): Promise<readonly string[]>;
}>;

function current(userId: string) {
  return and(eq(reason.userId, userId), isNull(reason.removedAt));
}

async function updateOwn(db: Database, userId: string, reasonId: string, values: Partial<typeof reason.$inferInsert>) {
  const updated = await db
    .update(reason)
    .set(values)
    .where(and(eq(reason.id, reasonId), current(userId)))
    .returning({ id: reason.id });

  if (updated.length === 0) {
    throw new ReasonNotFoundError();
  }
}

export function createReasonRepository(db: Database): ReasonRepository {
  return {
    async listByUser(userId) {
      const rows = await db.select().from(reason).where(current(userId)).orderBy(asc(reason.position), asc(reason.createdAt));
      return rows.map(toReason);
    },

    async hasAny(userId) {
      const rows = await db.select({ id: reason.id }).from(reason).where(eq(reason.userId, userId)).limit(1);
      return rows.length > 0;
    },

    async insertDefaults(userId, defaults) {
      // Dos pedidos simultáneos del mismo usuario nuevo no pueden duplicar los motivos.
      await db
        .insert(reason)
        .values(defaults.map((value) => toNewReasonRow(userId, value)))
        .onConflictDoNothing();
    },

    async insert(userId, value) {
      const [row] = await db.insert(reason).values(toNewReasonRow(userId, value)).returning();
      return toReason(row);
    },

    rename(userId, reasonId, name) {
      return updateOwn(db, userId, reasonId, { name });
    },

    markRemoved(userId, reasonId) {
      return updateOwn(db, userId, reasonId, { removedAt: new Date() });
    },

    async findCurrentIds(userId, reasonIds) {
      if (reasonIds.length === 0) {
        return [];
      }

      const rows = await db
        .select({ id: reason.id })
        .from(reason)
        .where(and(current(userId), inArray(reason.id, [...reasonIds])));
      return rows.map(({ id }) => id);
    },
  };
}
