import { and, desc, eq } from "drizzle-orm";

import { GameNotFoundError } from "@/model/game/errors";
import type { NewPriceSeen, PriceSeen } from "@/model/game/price-seen";
import { PriceSeenNotFoundError } from "@/model/game/price-seen-errors";
import type { Database } from "@/persistence/db";
import { toNewPriceSeenRow, toPriceSeen, toPriceSeenValues } from "@/persistence/mapper/game/price-seen-mapper";
import { libraryGame } from "@/persistence/sql/game/library-game";
import { priceSeen } from "@/persistence/sql/game/price-seen";
import { store } from "@/persistence/sql/store/store";

export type PriceSeenRepository = Readonly<{
  add(userId: string, gameId: string, value: NewPriceSeen): Promise<void>;
  update(userId: string, priceSeenId: string, value: NewPriceSeen): Promise<void>;
  remove(userId: string, priceSeenId: string): Promise<void>;
}>;

/** Lo anotado con el nombre de la tienda, lo más reciente primero. Quien llama filtra por usuario. */
export function selectPricesSeen(db: Database) {
  return db
    .select({ priceSeen, storeName: store.name })
    .from(priceSeen)
    .innerJoin(store, eq(priceSeen.storeId, store.id))
    .orderBy(desc(priceSeen.seenOn), desc(priceSeen.createdAt), desc(priceSeen.id));
}

type PriceSeenWithStore = Awaited<ReturnType<ReturnType<typeof selectPricesSeen>["where"]>>[number];

export function groupPricesSeenByGame(rows: readonly PriceSeenWithStore[]): ReadonlyMap<string, PriceSeen[]> {
  const byGame = new Map<string, PriceSeen[]>();

  for (const row of rows) {
    const list = byGame.get(row.priceSeen.libraryGameId) ?? [];
    list.push(toPriceSeen(row.priceSeen, row.storeName));
    byGame.set(row.priceSeen.libraryGameId, list);
  }

  return byGame;
}

function ownPriceSeen(userId: string, priceSeenId: string) {
  return and(eq(priceSeen.id, priceSeenId), eq(priceSeen.userId, userId));
}

function assertFound(rows: readonly unknown[]): void {
  if (rows.length === 0) {
    throw new PriceSeenNotFoundError();
  }
}

export function createPriceSeenRepository(db: Database): PriceSeenRepository {
  return {
    add(userId, gameId, value) {
      return db.transaction(async (tx) => {
        const [game] = await tx
          .select({ id: libraryGame.id })
          .from(libraryGame)
          .where(and(eq(libraryGame.id, gameId), eq(libraryGame.userId, userId)))
          .limit(1);

        if (!game) {
          throw new GameNotFoundError();
        }

        await tx.insert(priceSeen).values(toNewPriceSeenRow(userId, gameId, value));
      });
    },

    async update(userId, priceSeenId, value) {
      assertFound(
        await db
          .update(priceSeen)
          .set(toPriceSeenValues(value))
          .where(ownPriceSeen(userId, priceSeenId))
          .returning({ id: priceSeen.id }),
      );
    },

    async remove(userId, priceSeenId) {
      assertFound(await db.delete(priceSeen).where(ownPriceSeen(userId, priceSeenId)).returning({ id: priceSeen.id }));
    },
  };
}
