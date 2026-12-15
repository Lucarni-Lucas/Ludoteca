import { and, eq, inArray, isNull } from "drizzle-orm";

import { markCopyLost, NO_LOST_MARK } from "@/model/copy/copy";
import type { EndPlan, ReactivationPlan } from "@/model/subscription/ending";
import { SubscriptionNotActiveError, SubscriptionNotEndedError } from "@/model/subscription/errors";
import type { Database } from "@/persistence/db";
import { copy } from "@/persistence/sql/copy/copy";
import { subscription } from "@/persistence/sql/subscription/subscription";

/** Lo que cambia al poner al día a un usuario: cobros que avanzan y prepagas que vencieron (`09` design.md §5). */
export type SubscriptionSettlement = Readonly<{
  charges: readonly Readonly<{ id: string; nextChargeOn: string }>[];
  ends: readonly Readonly<{ id: string; plan: EndPlan }>[];
}>;

export type SubscriptionEndingWriter = Readonly<{
  settle(userId: string, settlement: SubscriptionSettlement): Promise<void>;
  end(userId: string, id: string, plan: EndPlan): Promise<void>;
  /** `nextChargeOn` solo en una que se renueva: el cobro ya puesto al día. */
  reactivate(userId: string, id: string, plan: ReactivationPlan, nextChargeOn: string | null): Promise<void>;
}>;

function ownSubscription(userId: string, id: string) {
  return and(eq(subscription.id, id), eq(subscription.userId, userId));
}

/** Las copias se buscan también por usuario y por suscripción: un id ajeno en el plan no alcanza a nadie. */
function ownLinkedCopies(userId: string, id: string, copyIds: readonly string[]) {
  return and(eq(copy.userId, userId), eq(copy.subscriptionId, id), inArray(copy.id, copyIds));
}

async function endIn(tx: Database, userId: string, id: string, plan: EndPlan): Promise<void> {
  const ended = await tx
    .update(subscription)
    .set({ endedOn: plan.endedOn })
    .where(and(ownSubscription(userId, id), isNull(subscription.endedOn)))
    .returning({ id: subscription.id });

  if (ended.length === 0) {
    throw new SubscriptionNotActiveError();
  }

  if (plan.lostCopyIds.length > 0) {
    await tx
      .update(copy)
      .set(markCopyLost(plan.endedOn, "subscription_ended"))
      .where(and(ownLinkedCopies(userId, id, plan.lostCopyIds), isNull(copy.lostAt)));
  }
}

export function createSubscriptionEndingWriter(db: Database): SubscriptionEndingWriter {
  return {
    settle(userId, settlement) {
      if (settlement.charges.length === 0 && settlement.ends.length === 0) {
        return Promise.resolve();
      }

      return db.transaction(async (tx) => {
        for (const charge of settlement.charges) {
          await tx
            .update(subscription)
            .set({ nextChargeOn: charge.nextChargeOn })
            .where(and(ownSubscription(userId, charge.id), eq(subscription.renews, true)));
        }

        for (const ending of settlement.ends) {
          await endIn(tx, userId, ending.id, ending.plan);
        }
      });
    },

    end(userId, id, plan) {
      return db.transaction((tx) => endIn(tx, userId, id, plan));
    },

    reactivate(userId, id, plan, nextChargeOn) {
      return db.transaction(async (tx) => {
        const values = {
          endedOn: null,
          ...(plan.expiresOn ? { expiresOn: plan.expiresOn } : {}),
          ...(nextChargeOn ? { nextChargeOn } : {}),
        };
        const reactivated = await tx
          .update(subscription)
          .set(values)
          .where(ownSubscription(userId, id))
          .returning({ id: subscription.id });

        if (reactivated.length === 0) {
          throw new SubscriptionNotEndedError();
        }

        if (plan.recoveredCopyIds.length > 0) {
          await tx
            .update(copy)
            .set(NO_LOST_MARK)
            .where(and(ownLinkedCopies(userId, id, plan.recoveredCopyIds), eq(copy.lostReason, "subscription_ended")));
        }
      });
    },
  };
}
