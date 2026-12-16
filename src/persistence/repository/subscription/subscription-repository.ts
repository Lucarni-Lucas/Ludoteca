import { and, asc, eq, isNull } from "drizzle-orm";

import { SubscriptionNotFoundError } from "@/model/subscription/errors";
import type { NewSubscription, Subscription } from "@/model/subscription/subscription";
import type { Database } from "@/persistence/db";
import { toSubscription, toSubscriptionValues } from "@/persistence/mapper/subscription/subscription-mapper";
import { subscription } from "@/persistence/sql/subscription/subscription";

/** Una suscripción activa con su dueño: lo que pone al día el cron, que no tiene sesión. */
export type OwnedSubscription = Readonly<{ userId: string; subscription: Subscription }>;

export type SubscriptionRepository = Readonly<{
  listByUser(userId: string): Promise<readonly Subscription[]>;
  findById(userId: string, id: string): Promise<Subscription | null>;
  create(userId: string, value: NewSubscription): Promise<Subscription>;
  update(userId: string, id: string, value: NewSubscription): Promise<Subscription>;
  updatePrice(userId: string, id: string, price: number | null): Promise<void>;
  /**
   * Las activas de **todos** los usuarios. Es la única consulta que no filtra por usuario: la usa solo el cron, que
   * no tiene sesión, para ponerlas al día y avisar (`09` design.md §11).
   */
  listAllActive(): Promise<readonly OwnedSubscription[]>;
}>;

function ownSubscription(userId: string, id: string) {
  return and(eq(subscription.id, id), eq(subscription.userId, userId));
}

function foundOne(rows: readonly (typeof subscription.$inferSelect)[]): Subscription {
  const [row] = rows;

  if (!row) {
    throw new SubscriptionNotFoundError();
  }

  return toSubscription(row);
}

export function createSubscriptionRepository(db: Database): SubscriptionRepository {
  return {
    async listByUser(userId) {
      const rows = await db
        .select()
        .from(subscription)
        .where(eq(subscription.userId, userId))
        .orderBy(asc(subscription.name), asc(subscription.createdAt));
      return rows.map(toSubscription);
    },

    async findById(userId, id) {
      const [row] = await db.select().from(subscription).where(ownSubscription(userId, id)).limit(1);
      return row ? toSubscription(row) : null;
    },

    async create(userId, value) {
      return foundOne(await db.insert(subscription).values({ userId, ...toSubscriptionValues(value) }).returning());
    },

    async update(userId, id, value) {
      return foundOne(await db.update(subscription).set(toSubscriptionValues(value)).where(ownSubscription(userId, id)).returning());
    },

    async updatePrice(userId, id, price) {
      foundOne(
        await db
          .update(subscription)
          .set({ price })
          .where(and(ownSubscription(userId, id), eq(subscription.renews, true)))
          .returning(),
      );
    },

    async listAllActive() {
      const rows = await db.select().from(subscription).where(isNull(subscription.endedOn));
      return rows.map((row) => ({ userId: row.userId, subscription: toSubscription(row) }));
    },
  };
}
