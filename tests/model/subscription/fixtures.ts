import type { PrepaidSubscription, RenewingSubscription } from "@/model/subscription/subscription";

export function renewing(overrides: Partial<RenewingSubscription> = {}): RenewingSubscription {
  return {
    id: "game-pass",
    kind: "renewing",
    name: "Game Pass",
    price: 1000,
    currency: "ARS",
    periodMonths: 1,
    nextChargeOn: "2025-11-18",
    billingDay: 18,
    startedOn: "2025-01-18",
    endedOn: null,
    ...overrides,
  };
}

export function prepaid(overrides: Partial<PrepaidSubscription> = {}): PrepaidSubscription {
  return {
    id: "ubisoft",
    kind: "prepaid",
    name: "Ubisoft+",
    description: "1 mes de regalo",
    startedOn: "2025-10-23",
    expiresOn: "2025-11-22",
    endedOn: null,
    ...overrides,
  };
}
