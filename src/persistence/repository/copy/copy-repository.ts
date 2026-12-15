import { and, asc, eq, inArray, isNull } from "drizzle-orm";

import { CopyNotFoundError } from "@/model/copy/errors";
import type { LostMark } from "@/model/copy/copy";
import type { FamilyCopyRef, FamilyExitPlan } from "@/model/copy/family";
import { NO_LOST_MARK } from "@/model/copy/copy";
import type { NewCopy } from "@/model/copy/new-copy";
import { GameNotFoundError } from "@/model/game/errors";
import type { StoreCopyRecord } from "@/model/store/stores-overview";
import type { SubscriptionCopy } from "@/model/subscription/linking";
import type { Database } from "@/persistence/db";
import { toNewCopyRow, toStoreCopyRecord, toSubscriptionCopy } from "@/persistence/mapper/copy/copy-mapper";
import { copy } from "@/persistence/sql/copy/copy";
import { catalogGame } from "@/persistence/sql/game/catalog-game";
import { libraryGame } from "@/persistence/sql/game/library-game";
import { store } from "@/persistence/sql/store/store";
import { rearmDuplicateWarning } from "@/persistence/repository/game/duplicate-warning-writer";

export type CopyRepository = Readonly<{
  addCopy(userId: string, gameId: string, value: NewCopy): Promise<void>;
  markLost(userId: string, copyId: string, mark: LostMark): Promise<void>;
  recover(userId: string, copyId: string): Promise<void>;
  remove(userId: string, copyId: string): Promise<void>;
  /** Todas las copias del usuario con lo justo para contar por tienda (`05` design.md §12). */
  listStoreCopies(userId: string): Promise<readonly StoreCopyRecord[]>;
  /** Las copias de una tienda con el título de su juego, para el panel de la familia (`05` design.md §13). */
  listFamilyRefs(userId: string, storeId: string): Promise<readonly FamilyCopyRef[]>;
  leaveFamily(userId: string, plan: FamilyExitPlan): Promise<void>;
  /** Devuelve cuántas copias volvieron: solo las que siguen siendo Familia y perdidas por salir de la familia. */
  undoLeaveFamily(userId: string, copyIds: readonly string[]): Promise<number>;
  /** Las copias Suscripción del usuario con su juego, su tienda y su vínculo (`09` design.md §7). */
  listSubscriptionCopies(userId: string): Promise<readonly SubscriptionCopy[]>;
  /** Vincula (o desvincula, con `null`) copias Suscripción del usuario; devuelve cuántas cambió. */
  linkSubscription(userId: string, copyIds: readonly string[], subscriptionId: string | null): Promise<number>;
}>;

function ownCopy(userId: string, copyId: string) {
  return and(eq(copy.id, copyId), eq(copy.userId, userId));
}

function assertFound(rows: readonly unknown[]): void {
  if (rows.length === 0) {
    throw new CopyNotFoundError();
  }
}

async function assertOwnGame(tx: Database, userId: string, gameId: string): Promise<void> {
  const rows = await tx
    .select({ id: libraryGame.id })
    .from(libraryGame)
    .where(and(eq(libraryGame.id, gameId), eq(libraryGame.userId, userId)))
    .limit(1);

  if (rows.length === 0) {
    throw new GameNotFoundError();
  }
}

export function createCopyRepository(db: Database): CopyRepository {
  async function updateOwnCopy(
    userId: string,
    copyId: string,
    values: Partial<typeof copy.$inferInsert>,
  ): Promise<void> {
    assertFound(await db.update(copy).set(values).where(ownCopy(userId, copyId)).returning({ id: copy.id }));
  }

  return {
    addCopy(userId, gameId, value) {
      return db.transaction(async (tx) => {
        await assertOwnGame(tx, userId, gameId);
        const added = await tx
          .insert(copy)
          .values(toNewCopyRow(userId, gameId, value))
          .returning({ libraryGameId: copy.libraryGameId, kind: copy.kind });
        await rearmDuplicateWarning(tx, userId, added);
      });
    },

    markLost(userId, copyId, mark) {
      return updateOwnCopy(userId, copyId, mark);
    },

    recover(userId, copyId) {
      return updateOwnCopy(userId, copyId, NO_LOST_MARK);
    },

    async remove(userId, copyId) {
      assertFound(await db.delete(copy).where(ownCopy(userId, copyId)).returning({ id: copy.id }));
    },

    async listFamilyRefs(userId, storeId) {
      return db
        .select({
          copyId: copy.id,
          libraryGameId: copy.libraryGameId,
          title: catalogGame.title,
          kind: copy.kind,
          lostAt: copy.lostAt,
        })
        .from(copy)
        .innerJoin(libraryGame, eq(libraryGame.id, copy.libraryGameId))
        .innerJoin(catalogGame, eq(catalogGame.id, libraryGame.catalogGameId))
        .where(and(eq(copy.userId, userId), eq(copy.storeId, storeId)))
        .orderBy(asc(catalogGame.title));
    },

    async leaveFamily(userId, plan) {
      if (plan.copyIds.length === 0) {
        return;
      }

      await db
        .update(copy)
        .set(plan.mark)
        .where(and(eq(copy.userId, userId), inArray(copy.id, plan.copyIds), eq(copy.kind, "family"), isNull(copy.lostAt)));
    },

    async undoLeaveFamily(userId, copyIds) {
      if (copyIds.length === 0) {
        return 0;
      }

      const restored = await db
        .update(copy)
        .set(NO_LOST_MARK)
        .where(
          and(eq(copy.userId, userId), inArray(copy.id, copyIds), eq(copy.kind, "family"), eq(copy.lostReason, "left_family")),
        )
        .returning({ id: copy.id });
      return restored.length;
    },

    async listSubscriptionCopies(userId) {
      const rows = await db
        .select({
          id: copy.id,
          libraryGameId: copy.libraryGameId,
          kind: copy.kind,
          lostAt: copy.lostAt,
          lostReason: copy.lostReason,
          subscriptionId: copy.subscriptionId,
          title: catalogGame.title,
          storeName: store.name,
        })
        .from(copy)
        .innerJoin(libraryGame, eq(libraryGame.id, copy.libraryGameId))
        .innerJoin(catalogGame, eq(catalogGame.id, libraryGame.catalogGameId))
        .innerJoin(store, eq(store.id, copy.storeId))
        .where(and(eq(copy.userId, userId), eq(libraryGame.userId, userId), eq(copy.kind, "subscription")))
        .orderBy(asc(catalogGame.title));
      return rows.map(toSubscriptionCopy);
    },

    async linkSubscription(userId, copyIds, subscriptionId) {
      if (copyIds.length === 0) {
        return 0;
      }

      const linked = await db
        .update(copy)
        .set({ subscriptionId })
        .where(and(eq(copy.userId, userId), inArray(copy.id, copyIds), eq(copy.kind, "subscription")))
        .returning({ id: copy.id });
      return linked.length;
    },

    async listStoreCopies(userId) {
      const rows = await db
        .select({
          storeId: copy.storeId,
          libraryGameId: copy.libraryGameId,
          hidden: libraryGame.hidden,
          lostAt: copy.lostAt,
          origin: copy.origin,
          createdAt: copy.createdAt,
        })
        .from(copy)
        .innerJoin(libraryGame, eq(libraryGame.id, copy.libraryGameId))
        .where(and(eq(copy.userId, userId), eq(libraryGame.userId, userId)));
      return rows.map(toStoreCopyRecord);
    },
  };
}
