import { describe, expect, it } from "vitest";

import { InvalidCurrencyError } from "@/model/game/price-seen-errors";
import {
  ExpiryBeforeStartError,
  InvalidBillingPeriodError,
  SubscriptionKindMismatchError,
  SubscriptionNameRequiredError,
  SubscriptionNameTooLongError,
  SubscriptionPriceNegativeError,
} from "@/model/subscription/errors";
import { applySubscriptionEdit, type SubscriptionInput, validateSubscription } from "@/model/subscription/subscription";

import { prepaid, renewing } from "./fixtures";

const TODAY = "2025-11-05";

const GAME_PASS: SubscriptionInput = {
  kind: "renewing",
  name: "Game Pass",
  price: 1000,
  currency: "ARS",
  periodMonths: 1,
  nextChargeOn: "2025-11-18",
};

const TRACKMANIA_FIELDS = {
  kind: "prepaid",
  name: "Trackmania · Club",
  description: "1 año pagado una vez",
  startedOn: "2026-01-14",
  expiresOn: "2027-01-14",
} as const;

const TRACKMANIA: SubscriptionInput = TRACKMANIA_FIELDS;

describe("validateSubscription", () => {
  it("Game Pass mensual", () => {
    const input = GAME_PASS;

    const valid = validateSubscription(input, TODAY);

    expect(valid).toEqual({
      kind: "renewing",
      name: "Game Pass",
      price: 1000,
      currency: "ARS",
      periodMonths: 1,
      nextChargeOn: "2025-11-18",
      billingDay: 18,
      startedOn: TODAY,
    });
  });

  it("Trackmania por un año", () => {
    const input = TRACKMANIA;

    const valid = validateSubscription(input, TODAY);

    expect(valid).toEqual({
      kind: "prepaid",
      name: "Trackmania · Club",
      description: "1 año pagado una vez",
      startedOn: "2026-01-14",
      expiresOn: "2027-01-14",
    });
  });

  it("acepta una que se renueva sin precio", () => {
    const input = { ...GAME_PASS, price: null };

    const valid = validateSubscription(input, TODAY);

    expect(valid).toMatchObject({ price: null });
  });

  it("rechaza un nombre vacío", () => {
    const input = { ...GAME_PASS, name: "" };

    const validate = () => validateSubscription(input, TODAY);

    expect(validate).toThrow(SubscriptionNameRequiredError);
  });

  it("rechaza un nombre de 61 caracteres y acepta uno de 60", () => {
    const tooLong = { ...GAME_PASS, name: "a".repeat(61) };
    const longest = { ...GAME_PASS, name: "a".repeat(60) };

    const validateTooLong = () => validateSubscription(tooLong, TODAY);
    const validateLongest = () => validateSubscription(longest, TODAY);

    expect(validateTooLong).toThrow(SubscriptionNameTooLongError);
    expect(validateLongest).not.toThrow();
  });

  it("rechaza una moneda que no es un código de tres letras", () => {
    const input = { ...GAME_PASS, currency: "ar" };

    const validate = () => validateSubscription(input, TODAY);

    expect(validate).toThrow(InvalidCurrencyError);
  });

  it("rechaza un período de 2 meses", () => {
    const input = { ...GAME_PASS, periodMonths: 2 };

    const validate = () => validateSubscription(input, TODAY);

    expect(validate).toThrow(InvalidBillingPeriodError);
  });

  it("rechaza un precio negativo", () => {
    const input = { ...GAME_PASS, price: -1 };

    const validate = () => validateSubscription(input, TODAY);

    expect(validate).toThrow(SubscriptionPriceNegativeError);
  });

  it("rechaza un vencimiento que no es posterior al inicio", () => {
    const input: SubscriptionInput = { ...TRACKMANIA_FIELDS, expiresOn: TRACKMANIA_FIELDS.startedOn };

    const validate = () => validateSubscription(input, TODAY);

    expect(validate).toThrow(ExpiryBeforeStartError);
  });

  it("guarda vacía una descripción en blanco", () => {
    const input = { ...TRACKMANIA, description: "" };

    const valid = validateSubscription(input, TODAY);

    expect(valid).toMatchObject({ description: null });
  });
});

describe("applySubscriptionEdit", () => {
  it("cambia el nombre y el cobro de una que se renueva sin tocar el precio ni el alta", () => {
    const current = renewing({ price: 1200, startedOn: "2025-01-18" });

    const edited = applySubscriptionEdit(current, {
      kind: "renewing",
      name: "PC Game Pass",
      currency: "ARS",
      periodMonths: 1,
      nextChargeOn: "2025-11-20",
    });

    expect(edited).toMatchObject({ name: "PC Game Pass", price: 1200, startedOn: "2025-01-18", billingDay: 20 });
  });

  it("no deja editar una que se renueva como si no se renovara", () => {
    const current = renewing();

    const edit = () => applySubscriptionEdit(current, TRACKMANIA_FIELDS);

    expect(edit).toThrow(SubscriptionKindMismatchError);
  });

  it("cambia el desde y el vencimiento de una que no se renueva", () => {
    const current = prepaid();

    const edited = applySubscriptionEdit(current, {
      kind: "prepaid",
      name: "Ubisoft+",
      description: null,
      startedOn: "2025-10-20",
      expiresOn: "2025-11-25",
    });

    expect(edited).toMatchObject({ startedOn: "2025-10-20", expiresOn: "2025-11-25", description: null });
  });
});
