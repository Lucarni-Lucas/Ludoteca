import type { SubscriptionCopy } from "@/model/subscription/linking";
import type { SubscriptionsScreen } from "@/model/subscription/screen";

import { prepaid, renewing } from "../../model/subscription/fixtures";

export const TODAY = "2025-11-05";

export const GAME_PASS = renewing({ id: "00000000-0000-4000-8000-000000000001", name: "Game Pass", price: 1000, currency: "ARS", nextChargeOn: "2025-11-18" });
export const SWITCH_ONLINE = renewing({
  id: "00000000-0000-4000-8000-000000000002",
  name: "Nintendo Switch Online",
  price: 12000,
  periodMonths: 12,
  nextChargeOn: "2026-06-09",
  billingDay: 9,
});
export const HUMBLE = renewing({ id: "00000000-0000-4000-8000-000000000003", name: "Humble Choice", price: 12, currency: "USD", nextChargeOn: "2025-12-02" });
export const TRACKMANIA = prepaid({
  id: "00000000-0000-4000-8000-000000000004",
  name: "Trackmania · Club",
  description: "1 año pagado una vez",
  startedOn: "2026-01-14",
  expiresOn: "2027-01-14",
});
export const UBISOFT = prepaid({ id: "00000000-0000-4000-8000-000000000005", name: "Ubisoft+", expiresOn: "2025-11-22" });

export function linkable(gameTitle: string): SubscriptionCopy {
  return {
    copyId: `copia-${gameTitle}`,
    gameId: `juego-${gameTitle}`,
    gameTitle,
    storeName: "Game Pass",
    kind: "subscription",
    lostAt: null,
    lostReason: null,
    subscriptionId: null,
  };
}

export function screenWith(overrides: Partial<SubscriptionsScreen> = {}): SubscriptionsScreen {
  return {
    totals: [],
    nextCharge: null,
    nextExpiry: null,
    nextExpirySoon: false,
    renewing: [],
    prepaid: [],
    ended: [],
    linkable: [],
    chargeNoticeDays: 3,
    ...overrides,
  };
}
