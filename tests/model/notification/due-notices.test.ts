import { describe, expect, it } from "vitest";

import { dueSubscriptionNotices } from "@/model/notification/due-notices";
import { sentKey } from "@/model/notification/notice";
import { createClock } from "@/shared/clock";

import { prepaid, renewing } from "../subscription/fixtures";

const SETTINGS = { chargeNoticeDays: 3, expiryNoticeDays: 7 };
const NOTHING_SENT = new Set<string>();
const GAME_PASS = renewing({ id: "gp", name: "Game Pass", price: 1000, currency: "ARS", nextChargeOn: "2025-11-18" });
const UBISOFT = prepaid({ id: "ubi", name: "Ubisoft+", expiresOn: "2025-11-22" });

describe("dueSubscriptionNotices", () => {
  it("Tres días antes", () => {
    const subscriptions = [GAME_PASS];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-15", NOTHING_SENT);

    expect(notices).toEqual([
      { kind: "charge", key: "gp:2025-11-18", name: "Game Pass", date: "2025-11-18", daysLeft: 3, price: 1000, currency: "ARS" },
    ]);
  });

  it("Cobro sin precio", () => {
    const subscriptions = [{ ...GAME_PASS, price: null }];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-15", NOTHING_SENT);

    expect(notices[0]).toMatchObject({ kind: "charge", daysLeft: 3, price: null });
  });

  it("Siete días antes", () => {
    const subscriptions = [UBISOFT];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-15", NOTHING_SENT);

    expect(notices).toEqual([{ kind: "expiry", key: "ubi:2025-11-22", name: "Ubisoft+", date: "2025-11-22", daysLeft: 7 }]);
  });

  it("Cambiar los días", () => {
    const subscriptions = [GAME_PASS];

    const before = dueSubscriptionNotices(subscriptions, { ...SETTINGS, chargeNoticeDays: 5 }, "2025-11-12", NOTHING_SENT);
    const onTheDay = dueSubscriptionNotices(subscriptions, { ...SETTINGS, chargeNoticeDays: 5 }, "2025-11-13", NOTHING_SENT);

    expect(before).toEqual([]);
    expect(onTheDay[0]).toMatchObject({ daysLeft: 5 });
  });

  it("Hora del aviso", () => {
    const morning = createClock(() => new Date("2025-11-15T13:30:00.000Z"));
    const lateNight = createClock(() => new Date("2025-11-16T02:59:00.000Z"));

    const fromMorning = dueSubscriptionNotices([GAME_PASS], SETTINGS, morning.today(), NOTHING_SENT);
    const fromNight = dueSubscriptionNotices([GAME_PASS], SETTINGS, lateNight.today(), NOTHING_SENT);

    expect(fromMorning[0]).toMatchObject({ daysLeft: 3 });
    expect(fromNight[0]).toMatchObject({ daysLeft: 3 });
  });

  it("el 14 nov todavía no corresponde", () => {
    const subscriptions = [GAME_PASS];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-14", NOTHING_SENT);

    expect(notices).toEqual([]);
  });

  it("si el cron no corrió el 15, el 16 sale con los días que faltan", () => {
    const subscriptions = [GAME_PASS];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-16", NOTHING_SENT);

    expect(notices[0]).toMatchObject({ daysLeft: 2 });
  });

  it("con 0 días sale el mismo día del cobro", () => {
    const subscriptions = [GAME_PASS];

    const notices = dueSubscriptionNotices(subscriptions, { ...SETTINGS, chargeNoticeDays: 0 }, "2025-11-18", NOTHING_SENT);

    expect(notices[0]).toMatchObject({ daysLeft: 0 });
  });

  it("el día después del cobro no sale", () => {
    const subscriptions = [GAME_PASS];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-19", NOTHING_SENT);

    expect(notices).toEqual([]);
  });

  it("no repite un aviso ya anotado", () => {
    const sent = new Set([sentKey("charge", "gp:2025-11-18")]);

    const notices = dueSubscriptionNotices([GAME_PASS], SETTINGS, "2025-11-16", sent);

    expect(notices).toEqual([]);
  });

  it("las terminadas no avisan", () => {
    const subscriptions = [{ ...GAME_PASS, endedOn: "2025-11-01" }, { ...UBISOFT, endedOn: "2025-11-01" }];

    const notices = dueSubscriptionNotices(subscriptions, SETTINGS, "2025-11-15", NOTHING_SENT);

    expect(notices).toEqual([]);
  });
});
