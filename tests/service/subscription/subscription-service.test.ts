import { describe, expect, it } from "vitest";

import { CopyNotLinkableError, CopyNotSubscriptionError } from "@/model/copy/errors";
import { ReactivationDateNotFutureError, SubscriptionNotActiveError, SubscriptionNotFoundError } from "@/model/subscription/errors";
import type { SubscriptionCopy } from "@/model/subscription/linking";
import type { Subscription } from "@/model/subscription/subscription";
import { createSubscriptionService } from "@/service/subscription/subscription-service";
import { createClock } from "@/shared/clock";

import { prepaid, renewing } from "../../model/subscription/fixtures";
import { createFakeSubscriptionStore, fakeSettingsRepo, OTHER_USER, subscriptionCopy, USER_ID } from "./fakes";

const NOV_5 = createClock(() => new Date("2025-11-05T15:00:00.000Z"));
const NOV_19 = createClock(() => new Date("2025-11-19T15:00:00.000Z"));
const NOV_20 = createClock(() => new Date("2025-11-20T15:00:00.000Z"));

const GAME_PASS = renewing({ id: "gp", name: "Game Pass", price: 1000, currency: "ARS", nextChargeOn: "2025-11-18" });
const SWITCH_ONLINE = renewing({ id: "nso", name: "Nintendo Switch Online", price: 12000, periodMonths: 12, nextChargeOn: "2026-06-09", billingDay: 9 });
const UBISOFT = prepaid({ id: "ubi", name: "Ubisoft+", expiresOn: "2025-11-22" });

function build(subscriptions: readonly Subscription[], copies: readonly SubscriptionCopy[] = [], clock = NOV_5, owner = USER_ID) {
  const store = createFakeSubscriptionStore(
    subscriptions.map((subscription) => ({ userId: owner, subscription })),
    copies,
  );
  const service = createSubscriptionService({ ...store, settingsRepo: fakeSettingsRepo(), clock });
  return { service, store };
}

describe("getScreen", () => {
  it("Game Pass mensual", async () => {
    const { service } = build([GAME_PASS]);

    const screen = await service.getScreen(USER_ID);

    expect(screen.renewing.map((view) => [view.subscription.name, view.subscription.nextChargeOn])).toEqual([["Game Pass", "2025-11-18"]]);
  });

  it("Pasó el cobro", async () => {
    const { service, store } = build([GAME_PASS], [], NOV_19);

    const screen = await service.getScreen(USER_ID);

    expect(screen.renewing[0].subscription.nextChargeOn).toBe("2025-12-18");
    expect(store.endingWriter.settle).toHaveBeenCalledTimes(1);
  });

  it("Tarjetas de resumen", async () => {
    const { service } = build([GAME_PASS, SWITCH_ONLINE, UBISOFT]);

    const screen = await service.getScreen(USER_ID);

    expect(screen.totals).toEqual([{ currency: "ARS", amount: 2000, count: 2, missingPrices: 0 }]);
    expect(screen.nextCharge).toEqual({ id: "gp", name: "Game Pass", date: "2025-11-18", daysLeft: 13 });
    expect(screen.nextExpiry).toEqual({ id: "ubi", name: "Ubisoft+", date: "2025-11-22", daysLeft: 17 });
    expect(screen.chargeNoticeDays).toBe(3);
  });

  it("no escribe nada si todo estaba al día", async () => {
    const { service, store } = build([GAME_PASS]);

    await service.getScreen(USER_ID);

    expect(store.endingWriter.settle).not.toHaveBeenCalled();
  });

  it("Vence una prepaga", async () => {
    const ac = subscriptionCopy("Assassin's Creed Mirage", { subscriptionId: "ubi" });
    const { service } = build([UBISOFT], [ac], createClock(() => new Date("2025-11-23T15:00:00.000Z")));

    const screen = await service.getScreen(USER_ID);

    expect(screen.prepaid).toEqual([]);
    expect(screen.ended).toEqual([{ subscription: { ...UBISOFT, endedOn: "2025-11-22" }, lostGames: 1 }]);
  });
});

describe("end y reactivate", () => {
  it("Cancelar Game Pass", async () => {
    const ori = subscriptionCopy("Ori", { subscriptionId: "gp" });
    const { service } = build([GAME_PASS], [ori], NOV_20);

    await service.end(USER_ID, "gp");
    const screen = await service.getScreen(USER_ID);

    expect(screen.ended).toEqual([{ subscription: { ...GAME_PASS, endedOn: "2025-11-20" }, lostGames: 1 }]);
  });

  it("Volver a Game Pass", async () => {
    const ori = subscriptionCopy("Ori", { subscriptionId: "gp" });
    const { service, store } = build([GAME_PASS], [ori], NOV_20);
    await service.end(USER_ID, "gp");

    await service.reactivate(USER_ID, "gp", null);

    expect(store.copies()[0]).toMatchObject({ lostAt: null, lostReason: null, subscriptionId: "gp" });
    expect(store.rows()[0].subscription).toMatchObject({ endedOn: null, nextChargeOn: "2025-12-18" });
  });

  it("terminar una de otro usuario da que no existe", async () => {
    const { service } = build([GAME_PASS], [], NOV_5, OTHER_USER);

    const ending = service.end(USER_ID, "gp");

    await expect(ending).rejects.toBeInstanceOf(SubscriptionNotFoundError);
  });

  it("reactivar una prepaga con una fecha pasada da el error del modelo", async () => {
    const { service } = build([{ ...UBISOFT, endedOn: "2025-11-22" }], [], createClock(() => new Date("2025-12-01T15:00:00.000Z")));

    const reactivating = service.reactivate(USER_ID, "ubi", "2025-11-30");

    await expect(reactivating).rejects.toBeInstanceOf(ReactivationDateNotFutureError);
  });
});

describe("vincular copias", () => {
  it("Vincular una copia", async () => {
    const forza = subscriptionCopy("Forza Horizon 5");
    const { service } = build([GAME_PASS], [forza]);

    await service.linkCopy(USER_ID, forza.copyId, "gp");
    const screen = await service.getScreen(USER_ID);

    expect(screen.renewing[0].games.map((game) => game.title)).toEqual(["Forza Horizon 5"]);
  });

  it("Vincular varias", async () => {
    const forza = subscriptionCopy("Forza Horizon 5");
    const hiFiRush = subscriptionCopy("Hi-Fi Rush");
    const { service } = build([GAME_PASS], [forza, hiFiRush]);

    const linked = await service.linkCopies(USER_ID, "gp", [forza.copyId, hiFiRush.copyId]);
    const screen = await service.getScreen(USER_ID);

    expect(linked).toBe(2);
    expect(screen.renewing[0].games.map((game) => game.title)).toEqual(["Forza Horizon 5", "Hi-Fi Rush"]);
    expect(screen.linkable).toEqual([]);
  });

  it("Nada para vincular", async () => {
    const { service } = build([GAME_PASS], [subscriptionCopy("Ori", { subscriptionId: "gp" })]);

    const screen = await service.getScreen(USER_ID);

    expect(screen.linkable).toEqual([]);
  });

  it("no vincula a una terminada ni a una ajena", async () => {
    const forza = subscriptionCopy("Forza Horizon 5");
    const { service } = build([{ ...GAME_PASS, endedOn: "2025-10-01" }], [forza]);

    const toEnded = service.linkCopies(USER_ID, "gp", [forza.copyId]);
    const toMissing = service.linkCopy(USER_ID, forza.copyId, "ajena");

    await expect(toEnded).rejects.toBeInstanceOf(SubscriptionNotActiveError);
    await expect(toMissing).rejects.toBeInstanceOf(SubscriptionNotFoundError);
  });

  it("si una de la lista ya está vinculada a otra, no vincula ninguna", async () => {
    const forza = subscriptionCopy("Forza Horizon 5");
    const halo = subscriptionCopy("Halo", { subscriptionId: "otra" });
    const { service, store } = build([GAME_PASS], [forza, halo]);

    const linking = service.linkCopies(USER_ID, "gp", [forza.copyId, halo.copyId]);

    await expect(linking).rejects.toBeInstanceOf(CopyNotLinkableError);
    expect(store.copyRepo.linkSubscription).not.toHaveBeenCalled();
  });

  it("desde la ficha no vincula una copia que no es Suscripción", async () => {
    const { service } = build([GAME_PASS]);

    const linking = service.linkCopy(USER_ID, "copia-comprada", "gp");

    await expect(linking).rejects.toBeInstanceOf(CopyNotSubscriptionError);
  });
});

describe("add, edit y setPrice", () => {
  it("agrega una que se renueva con el alta de hoy", async () => {
    const { service, store } = build([]);

    await service.add(USER_ID, { kind: "renewing", name: "Game Pass", price: 1000, currency: "ARS", periodMonths: 1, nextChargeOn: "2025-11-18" });

    expect(store.rows()[0].subscription).toMatchObject({ name: "Game Pass", startedOn: "2025-11-05", billingDay: 18 });
  });

  it("cambia el precio y no edita una terminada", async () => {
    const { service, store } = build([GAME_PASS, { ...SWITCH_ONLINE, endedOn: "2025-10-01" }]);

    await service.setPrice(USER_ID, "gp", 1200);
    const editing = service.edit(USER_ID, "nso", { kind: "renewing", name: "NSO", currency: "ARS", periodMonths: 12, nextChargeOn: "2026-06-09" });

    expect(store.rows()[0].subscription).toMatchObject({ price: 1200 });
    await expect(editing).rejects.toBeInstanceOf(SubscriptionNotActiveError);
  });
});

describe("settleAll", () => {
  it("pone al día las de todos los usuarios y cuenta los que cambiaron", async () => {
    const store = createFakeSubscriptionStore([
      { userId: USER_ID, subscription: GAME_PASS },
      { userId: OTHER_USER, subscription: { ...GAME_PASS, nextChargeOn: "2025-12-01" } },
    ]);
    const service = createSubscriptionService({ ...store, settingsRepo: fakeSettingsRepo(), clock: NOV_19 });

    const changed = await service.settleAll();

    expect(changed).toBe(1);
    expect(store.endingWriter.settle).toHaveBeenCalledWith(USER_ID, { charges: [{ id: "gp", nextChargeOn: "2025-12-18" }], ends: [] });
  });
});
