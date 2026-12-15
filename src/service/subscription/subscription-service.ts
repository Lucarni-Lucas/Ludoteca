import type { NoticeSettings } from "@/model/account/settings";
import { CopyNotLinkableError, CopyNotSubscriptionError } from "@/model/copy/errors";
import { settleCharge } from "@/model/subscription/billing";
import { type EndPlan, gamesLostByEnd, planEnd, planReactivation, type ReactivationPlan } from "@/model/subscription/ending";
import { SubscriptionNotActiveError, SubscriptionNotFoundError } from "@/model/subscription/errors";
import { type PrepaidProgress, prepaidProgress } from "@/model/subscription/expiry";
import {
  assertLinkable,
  linkableCopies,
  type SubscriptionCopy,
  type SubscriptionGame,
  subscriptionGames,
} from "@/model/subscription/linking";
import { isSettled, needsCopiesToSettle, planSettlement, type SubscriptionSettlement } from "@/model/subscription/settlement";
import {
  applySubscriptionEdit,
  isActive,
  type NewSubscription,
  type PrepaidSubscription,
  type RenewingSubscription,
  type Subscription,
  type SubscriptionEdit,
  type SubscriptionInput,
  validateSubscription,
  validPrice,
} from "@/model/subscription/subscription";
import { type CurrencyTotal, monthlyTotals, nextCharge, nextExpiry } from "@/model/subscription/totals";
import { daysBetween } from "@/shared/calendar-day";
import type { Clock } from "@/shared/clock";

type OwnedSubscription = Readonly<{ userId: string; subscription: Subscription }>;

type SubscriptionServiceDependencies = Readonly<{
  subscriptionRepo: Readonly<{
    listByUser(userId: string): Promise<readonly Subscription[]>;
    findById(userId: string, id: string): Promise<Subscription | null>;
    create(userId: string, value: NewSubscription): Promise<Subscription>;
    update(userId: string, id: string, value: NewSubscription): Promise<Subscription>;
    updatePrice(userId: string, id: string, price: number | null): Promise<void>;
    listAllActive(): Promise<readonly OwnedSubscription[]>;
  }>;
  endingWriter: Readonly<{
    settle(userId: string, settlement: SubscriptionSettlement): Promise<void>;
    end(userId: string, id: string, plan: EndPlan): Promise<void>;
    reactivate(userId: string, id: string, plan: ReactivationPlan, nextChargeOn: string | null): Promise<void>;
  }>;
  copyRepo: Readonly<{
    listSubscriptionCopies(userId: string): Promise<readonly SubscriptionCopy[]>;
    linkSubscription(userId: string, copyIds: readonly string[], subscriptionId: string | null): Promise<number>;
  }>;
  settingsRepo: Readonly<{ findNoticeSettings(userId: string): Promise<NoticeSettings> }>;
  clock: Clock;
}>;

/** Un cobro o un vencimiento del resumen, con los días que faltan. */
export type UpcomingDate = Readonly<{ id: string; name: string; date: string; daysLeft: number }>;

export type RenewingView = Readonly<{ subscription: RenewingSubscription; games: readonly SubscriptionGame[] }>;
export type PrepaidView = Readonly<{
  subscription: PrepaidSubscription;
  games: readonly SubscriptionGame[];
  progress: PrepaidProgress;
}>;
export type EndedView = Readonly<{ subscription: Subscription; lostGames: number }>;

/** Todo lo que muestra Suscripciones, ya puesto al día (`09` design.md §5 a §7). */
export type SubscriptionsScreen = Readonly<{
  totals: readonly CurrencyTotal[];
  nextCharge: UpcomingDate | null;
  nextExpiry: UpcomingDate | null;
  renewing: readonly RenewingView[];
  prepaid: readonly PrepaidView[];
  ended: readonly EndedView[];
  /** Las copias Suscripción vigentes y sin vincular: las que ofrece «Vincular juegos». */
  linkable: readonly SubscriptionCopy[];
  chargeNoticeDays: number;
}>;

/** Las activas, para «¿De qué suscripción?» en la ficha. */
export type SubscriptionOption = Readonly<{ id: string; name: string }>;

export type SubscriptionService = Readonly<{
  getScreen(userId: string): Promise<SubscriptionsScreen>;
  listActiveOptions(userId: string): Promise<readonly SubscriptionOption[]>;
  add(userId: string, input: SubscriptionInput): Promise<void>;
  edit(userId: string, id: string, edit: SubscriptionEdit): Promise<void>;
  setPrice(userId: string, id: string, price: number | null): Promise<void>;
  end(userId: string, id: string): Promise<void>;
  /** `expiresOn` solo en una que no se renueva: el vencimiento nuevo. */
  reactivate(userId: string, id: string, expiresOn: string | null): Promise<void>;
  /** «Vincular juegos»: devuelve cuántas copias vinculó. */
  linkCopies(userId: string, id: string, copyIds: readonly string[]): Promise<number>;
  /** Desde la copia, en la ficha; `null` la deja sin vincular. */
  linkCopy(userId: string, copyId: string, subscriptionId: string | null): Promise<void>;
  /** Pone al día las de todos: lo llama el cron de las 10 (`09` design.md §11). Devuelve cuántos usuarios cambiaron. */
  settleAll(): Promise<number>;
}>;

function upcoming(subscription: Subscription, date: string, today: string): UpcomingDate {
  return { id: subscription.id, name: subscription.name, date, daysLeft: daysBetween(today, date) };
}

function isRenewing(subscription: Subscription): subscription is RenewingSubscription {
  return subscription.kind === "renewing";
}

export function createSubscriptionService({
  subscriptionRepo,
  endingWriter,
  copyRepo,
  settingsRepo,
  clock,
}: SubscriptionServiceDependencies): SubscriptionService {
  async function findOwn(userId: string, id: string): Promise<Subscription> {
    const subscription = await subscriptionRepo.findById(userId, id);

    if (!subscription) {
      throw new SubscriptionNotFoundError();
    }

    return subscription;
  }

  async function findActive(userId: string, id: string): Promise<Subscription> {
    const subscription = await findOwn(userId, id);

    if (!isActive(subscription)) {
      throw new SubscriptionNotActiveError();
    }

    return subscription;
  }

  /** Solo lee las copias si alguna prepaga venció: hacen falta para marcarlas. */
  async function settleUser(userId: string, subscriptions: readonly Subscription[]): Promise<boolean> {
    const today = clock.today();
    const copies = needsCopiesToSettle(subscriptions, today) ? await copyRepo.listSubscriptionCopies(userId) : [];
    const settlement = planSettlement(subscriptions, copies, today);

    if (isSettled(settlement)) {
      return false;
    }

    await endingWriter.settle(userId, settlement);
    return true;
  }

  function buildScreen(
    subscriptions: readonly Subscription[],
    copies: readonly SubscriptionCopy[],
    settings: NoticeSettings,
  ): SubscriptionsScreen {
    const today = clock.today();
    const active = subscriptions.filter(isActive);
    const charge = nextCharge(subscriptions);
    const expiry = nextExpiry(subscriptions);

    return {
      totals: monthlyTotals(subscriptions),
      nextCharge: charge ? upcoming(charge, charge.nextChargeOn, today) : null,
      nextExpiry: expiry ? upcoming(expiry, expiry.expiresOn, today) : null,
      renewing: active.filter(isRenewing).map((subscription) => ({ subscription, games: subscriptionGames(copies, subscription.id) })),
      prepaid: active
        .filter((subscription): subscription is PrepaidSubscription => subscription.kind === "prepaid")
        .map((subscription) => ({
          subscription,
          games: subscriptionGames(copies, subscription.id),
          progress: prepaidProgress(subscription, today, settings.expiryNoticeDays),
        })),
      ended: subscriptions
        .filter((subscription) => !isActive(subscription))
        .map((subscription) => ({ subscription, lostGames: gamesLostByEnd(subscription, copies) })),
      linkable: linkableCopies(copies),
      chargeNoticeDays: settings.chargeNoticeDays,
    };
  }

  return {
    async getScreen(userId) {
      const listed = await subscriptionRepo.listByUser(userId);
      const subscriptions = (await settleUser(userId, listed)) ? await subscriptionRepo.listByUser(userId) : listed;
      const [copies, settings] = await Promise.all([copyRepo.listSubscriptionCopies(userId), settingsRepo.findNoticeSettings(userId)]);

      return buildScreen(subscriptions, copies, settings);
    },

    async listActiveOptions(userId) {
      const subscriptions = await subscriptionRepo.listByUser(userId);
      return subscriptions.filter(isActive).map(({ id, name }) => ({ id, name }));
    },

    async add(userId, input) {
      await subscriptionRepo.create(userId, validateSubscription(input, clock.today()));
    },

    async edit(userId, id, edit) {
      const current = await findActive(userId, id);
      await subscriptionRepo.update(userId, id, applySubscriptionEdit(current, edit));
    },

    async setPrice(userId, id, price) {
      await findActive(userId, id);
      await subscriptionRepo.updatePrice(userId, id, validPrice(price));
    },

    async end(userId, id) {
      const subscription = await findActive(userId, id);
      const copies = await copyRepo.listSubscriptionCopies(userId);
      await endingWriter.end(userId, id, planEnd(subscription, copies, clock.today()));
    },

    async reactivate(userId, id, expiresOn) {
      const subscription = await findOwn(userId, id);
      const today = clock.today();
      const plan = planReactivation(subscription, await copyRepo.listSubscriptionCopies(userId), expiresOn, today);
      const nextChargeOn = isRenewing(subscription) ? settleCharge(subscription, today) : null;
      await endingWriter.reactivate(userId, id, plan, nextChargeOn);
    },

    async linkCopies(userId, id, copyIds) {
      await findActive(userId, id);
      const requested = new Set(copyIds);
      const selected = (await copyRepo.listSubscriptionCopies(userId)).filter((copy) => requested.has(copy.copyId));

      if (selected.length !== requested.size) {
        throw new CopyNotLinkableError();
      }

      assertLinkable(selected);
      return copyRepo.linkSubscription(userId, [...requested], id);
    },

    async linkCopy(userId, copyId, subscriptionId) {
      // La lista tiene solo copias Suscripción del usuario: si no está, no es una copia Suscripción suya.
      const copy = (await copyRepo.listSubscriptionCopies(userId)).find((candidate) => candidate.copyId === copyId);

      if (!copy) {
        throw new CopyNotSubscriptionError();
      }

      if (subscriptionId !== null) {
        await findActive(userId, subscriptionId);
      }

      await copyRepo.linkSubscription(userId, [copyId], subscriptionId);
    },

    async settleAll() {
      const byUser = Map.groupBy(await subscriptionRepo.listAllActive(), (owned) => owned.userId);
      let changed = 0;

      for (const [userId, owned] of byUser) {
        if (await settleUser(userId, owned.map(({ subscription }) => subscription))) {
          changed += 1;
        }
      }

      return changed;
    },
  };
}
