import { assertCurrencyCode } from "@/model/game/currency";
import { dayNumber, dayOfMonth } from "@/shared/calendar-day";

import {
  ExpiryBeforeStartError,
  InvalidBillingPeriodError,
  SubscriptionDescriptionTooLongError,
  SubscriptionKindMismatchError,
  SubscriptionNameRequiredError,
  SubscriptionNameTooLongError,
  SubscriptionPriceNegativeError,
} from "./errors";

/** Cada cuánto se cobra, en meses: mensual, trimestral, semestral o anual. */
export const BILLING_PERIODS = [1, 3, 6, 12] as const;

export type BillingPeriod = (typeof BILLING_PERIODS)[number];

export const MAX_SUBSCRIPTION_NAME_LENGTH = 60;
export const MAX_SUBSCRIPTION_DESCRIPTION_LENGTH = 80;

type SubscriptionBase = Readonly<{
  id: string;
  name: string;
  startedOn: string;
  /** Vacío mientras sigue; con fecha, está en «Terminadas». */
  endedOn: string | null;
}>;

export type RenewingSubscription = SubscriptionBase &
  Readonly<{
    kind: "renewing";
    /** El precio final que se cobra, con impuestos; vacío es «sin cargar». */
    price: number | null;
    currency: string;
    periodMonths: BillingPeriod;
    nextChargeOn: string;
    /** El día del mes en que cobra, para que un cobro del 31 vuelva al 31 después de febrero. */
    billingDay: number;
  }>;

export type PrepaidSubscription = SubscriptionBase &
  Readonly<{
    kind: "prepaid";
    description: string | null;
    expiresOn: string;
  }>;

export type Subscription = RenewingSubscription | PrepaidSubscription;

/** Lo que carga el usuario, todavía sin validar. */
export type SubscriptionInput =
  | Readonly<{
      kind: "renewing";
      name: string;
      price: number | null;
      currency: string;
      periodMonths: number;
      nextChargeOn: string;
    }>
  | Readonly<{
      kind: "prepaid";
      name: string;
      description: string | null;
      startedOn: string;
      expiresOn: string;
    }>;

/** Lo validado, listo para guardar. */
export type NewSubscription =
  | Omit<RenewingSubscription, "id" | "endedOn">
  | Omit<PrepaidSubscription, "id" | "endedOn">;

/** Al editar, el precio no viene: se cambia en la lista (`09` design.md §5). */
export type SubscriptionEdit =
  | Omit<Extract<SubscriptionInput, { kind: "renewing" }>, "price">
  | Extract<SubscriptionInput, { kind: "prepaid" }>;

export function isActive(subscription: Pick<Subscription, "endedOn">): boolean {
  return subscription.endedOn === null;
}

/** Se cuentan caracteres y no unidades de UTF-16: un emoji es uno solo. */
function characterCount(text: string): number {
  return Array.from(text).length;
}

function validName(name: string): string {
  if (name === "") {
    throw new SubscriptionNameRequiredError();
  }

  if (characterCount(name) > MAX_SUBSCRIPTION_NAME_LENGTH) {
    throw new SubscriptionNameTooLongError();
  }

  return name;
}

function validDescription(description: string | null): string | null {
  if (description !== null && characterCount(description) > MAX_SUBSCRIPTION_DESCRIPTION_LENGTH) {
    throw new SubscriptionDescriptionTooLongError();
  }

  return description === "" ? null : description;
}

function validPeriod(months: number): BillingPeriod {
  const period = BILLING_PERIODS.find((candidate) => candidate === months);

  if (period === undefined) {
    throw new InvalidBillingPeriodError();
  }

  return period;
}

export function validPrice(price: number | null): number | null {
  if (price !== null && price < 0) {
    throw new SubscriptionPriceNegativeError();
  }

  return price;
}

function validExpiry(startedOn: string, expiresOn: string): string {
  if (dayNumber(expiresOn) <= dayNumber(startedOn)) {
    throw new ExpiryBeforeStartError();
  }

  return expiresOn;
}

/** Una que se renueva arranca hoy; una que no, cuando dice el usuario («Desde»), para que la barra sea la real. */
export function validateSubscription(input: SubscriptionInput, today: string): NewSubscription {
  if (input.kind === "renewing") {
    return {
      kind: "renewing",
      name: validName(input.name),
      price: validPrice(input.price),
      currency: assertCurrencyCode(input.currency),
      periodMonths: validPeriod(input.periodMonths),
      nextChargeOn: input.nextChargeOn,
      billingDay: dayOfMonth(input.nextChargeOn),
      startedOn: today,
    };
  }

  return {
    kind: "prepaid",
    name: validName(input.name),
    description: validDescription(input.description),
    startedOn: input.startedOn,
    expiresOn: validExpiry(input.startedOn, input.expiresOn),
  };
}

/** Lo editado sobre lo que había: la clase no cambia, y en una que se renueva el precio y el alta quedan. */
export function applySubscriptionEdit(current: Subscription, edit: SubscriptionEdit): NewSubscription {
  if (current.kind !== edit.kind) {
    throw new SubscriptionKindMismatchError();
  }

  if (current.kind === "renewing" && edit.kind === "renewing") {
    const validated = validateSubscription({ ...edit, price: current.price }, current.startedOn);
    return { ...validated, startedOn: current.startedOn };
  }

  return validateSubscription(edit as Extract<SubscriptionInput, { kind: "prepaid" }>, current.startedOn);
}
