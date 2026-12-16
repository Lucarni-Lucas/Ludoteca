import { vi } from "vitest";

import { DEFAULT_NOTICE_SETTINGS, type NoticeSettings } from "@/model/account/settings";
import { markCopyLost, NO_LOST_MARK } from "@/model/copy/copy";
import type { EndPlan, ReactivationPlan } from "@/model/subscription/ending";
import { SubscriptionNotFoundError } from "@/model/subscription/errors";
import type { SubscriptionCopy } from "@/model/subscription/linking";
import type { SubscriptionSettlement } from "@/model/subscription/settlement";
import type { NewSubscription, Subscription } from "@/model/subscription/subscription";

export const USER_ID = "usuario";
export const OTHER_USER = "otro-usuario";

type Stored = Readonly<{ userId: string; subscription: Subscription }>;

/** Suscripciones y copias en memoria, con el mismo aislamiento por usuario que los repositorios reales. */
export function createFakeSubscriptionStore(initial: readonly Stored[] = [], initialCopies: readonly SubscriptionCopy[] = []) {
  let rows = [...initial];
  let copies = [...initialCopies];
  let nextId = 1;

  function own(userId: string, id: string): Stored | undefined {
    return rows.find((row) => row.userId === userId && row.subscription.id === id);
  }

  function replace(userId: string, id: string, change: (subscription: Subscription) => Subscription): void {
    rows = rows.map((row) => (row.userId === userId && row.subscription.id === id ? { userId, subscription: change(row.subscription) } : row));
  }

  function markCopies(ids: readonly string[], subscriptionId: string, change: (copy: SubscriptionCopy) => SubscriptionCopy): void {
    copies = copies.map((copy) => (ids.includes(copy.copyId) && copy.subscriptionId === subscriptionId ? change(copy) : copy));
  }

  const subscriptionRepo = {
    listByUser: vi.fn(async (userId: string) => rows.filter((row) => row.userId === userId).map((row) => row.subscription)),
    findById: vi.fn(async (userId: string, id: string) => own(userId, id)?.subscription ?? null),
    create: vi.fn(async (userId: string, value: NewSubscription) => {
      const subscription = { ...value, id: `nueva-${nextId++}`, endedOn: null } as Subscription;
      rows.push({ userId, subscription });
      return subscription;
    }),
    update: vi.fn(async (userId: string, id: string, value: NewSubscription) => {
      if (!own(userId, id)) {
        throw new SubscriptionNotFoundError();
      }

      replace(userId, id, (current) => ({ ...value, id, endedOn: current.endedOn }) as Subscription);
      return own(userId, id)?.subscription as Subscription;
    }),
    updatePrice: vi.fn(async (userId: string, id: string, price: number | null) => {
      replace(userId, id, (current) => ({ ...current, price }) as Subscription);
    }),
    listAllActive: vi.fn(async () => rows.filter((row) => row.subscription.endedOn === null)),
  };

  const endingWriter = {
    settle: vi.fn(async (userId: string, settlement: SubscriptionSettlement) => {
      for (const charge of settlement.charges) {
        replace(userId, charge.id, (current) => ({ ...current, nextChargeOn: charge.nextChargeOn }) as Subscription);
      }

      for (const ending of settlement.ends) {
        await endingWriter.end(userId, ending.id, ending.plan);
      }
    }),
    end: vi.fn(async (userId: string, id: string, plan: EndPlan) => {
      replace(userId, id, (current) => ({ ...current, endedOn: plan.endedOn }));
      markCopies(plan.lostCopyIds, id, (copy) => ({ ...copy, ...markCopyLost(plan.endedOn, "subscription_ended") }));
    }),
    reactivate: vi.fn(async (userId: string, id: string, plan: ReactivationPlan, nextChargeOn: string | null) => {
      replace(userId, id, (current) =>
        ({ ...current, endedOn: null, ...(plan.expiresOn ? { expiresOn: plan.expiresOn } : {}), ...(nextChargeOn ? { nextChargeOn } : {}) }) as Subscription,
      );
      markCopies(plan.recoveredCopyIds, id, (copy) => ({ ...copy, ...NO_LOST_MARK }));
    }),
  };

  const copyRepo = {
    listSubscriptionCopies: vi.fn(async (_userId: string) => copies),
    linkSubscription: vi.fn(async (_userId: string, ids: readonly string[], subscriptionId: string | null) => {
      copies = copies.map((copy) => (ids.includes(copy.copyId) ? { ...copy, subscriptionId } : copy));
      return ids.length;
    }),
  };

  return { subscriptionRepo, endingWriter, copyRepo, copies: () => copies, rows: () => rows };
}

export function fakeSettingsRepo(settings: Partial<NoticeSettings> = {}) {
  return { findNoticeSettings: vi.fn(async () => ({ ...DEFAULT_NOTICE_SETTINGS, ...settings })) };
}

export function subscriptionCopy(gameTitle: string, overrides: Partial<SubscriptionCopy> = {}): SubscriptionCopy {
  return {
    copyId: `copia-${gameTitle}`,
    gameId: `juego-${gameTitle}`,
    gameTitle,
    storeName: "Game Pass",
    kind: "subscription",
    lostAt: null,
    lostReason: null,
    subscriptionId: null,
    ...overrides,
  };
}
