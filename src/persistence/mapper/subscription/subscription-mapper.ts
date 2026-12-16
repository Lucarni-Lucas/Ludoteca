import type { BillingPeriod, NewSubscription, Subscription } from "@/model/subscription/subscription";
import type { subscription } from "@/persistence/sql/subscription/subscription";

type SubscriptionRow = typeof subscription.$inferSelect;
type NewSubscriptionRow = typeof subscription.$inferInsert;

/** Una fila a la que le falta un campo de su clase no la pudo guardar la app: se avisa en vez de inventar el dato. */
function present<T>(value: T | null, column: string): T {
  if (value === null) {
    throw new Error(`Suscripción sin ${column}`);
  }

  return value;
}

export function toSubscription(row: SubscriptionRow): Subscription {
  const base = { id: row.id, name: row.name, startedOn: row.startedOn, endedOn: row.endedOn };

  if (row.renews) {
    return {
      ...base,
      kind: "renewing",
      price: row.price,
      currency: present(row.currency, "currency"),
      periodMonths: present(row.periodMonths, "period_months") as BillingPeriod,
      nextChargeOn: present(row.nextChargeOn, "next_charge_on"),
      billingDay: present(row.billingDay, "billing_day"),
    };
  }

  return { ...base, kind: "prepaid", description: row.description, expiresOn: present(row.expiresOn, "expires_on") };
}

/** Los campos de la otra clase quedan vacíos: así editar no deja datos viejos de una clase en la otra. */
export function toSubscriptionValues(value: NewSubscription): Omit<NewSubscriptionRow, "userId"> {
  if (value.kind === "renewing") {
    return {
      name: value.name,
      description: null,
      renews: true,
      price: value.price,
      currency: value.currency,
      periodMonths: value.periodMonths,
      nextChargeOn: value.nextChargeOn,
      billingDay: value.billingDay,
      startedOn: value.startedOn,
      expiresOn: null,
    };
  }

  return {
    name: value.name,
    description: value.description,
    renews: false,
    price: null,
    currency: null,
    periodMonths: null,
    nextChargeOn: null,
    billingDay: null,
    startedOn: value.startedOn,
    expiresOn: value.expiresOn,
  };
}
