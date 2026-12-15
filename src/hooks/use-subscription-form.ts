"use client";

import { useState } from "react";

import type { SubscriptionEditFormInput, SubscriptionFormInput } from "@/app/(app)/subscriptions/subscription-schemas";
import type { Subscription } from "@/model/subscription/subscription";

export type { SubscriptionEditFormInput, SubscriptionFormInput };

export type SubscriptionKind = Subscription["kind"];

/** Lo que escribe el usuario en la ventana de agregar y editar; la forma la valida la acción y las reglas, el modelo. */
export type SubscriptionFormValues = Readonly<{
  /** Vacío al agregar, hasta que responde «¿Se renueva sola?». */
  kind: SubscriptionKind | null;
  name: string;
  price: string;
  currency: string;
  periodMonths: string;
  nextChargeOn: string;
  description: string;
  startedOn: string;
  expiresOn: string;
}>;

const MONTHLY = "1";

function initialValues(subscription: Subscription | null, today: string): SubscriptionFormValues {
  const empty = { name: "", price: "", currency: "", periodMonths: MONTHLY, nextChargeOn: "", description: "", startedOn: today, expiresOn: "" };

  if (!subscription) {
    return { ...empty, kind: null };
  }

  if (subscription.kind === "renewing") {
    return {
      ...empty,
      kind: "renewing",
      name: subscription.name,
      currency: subscription.currency,
      periodMonths: String(subscription.periodMonths),
      nextChargeOn: subscription.nextChargeOn,
    };
  }

  return {
    ...empty,
    kind: "prepaid",
    name: subscription.name,
    description: subscription.description ?? "",
    startedOn: subscription.startedOn,
    expiresOn: subscription.expiresOn,
  };
}

/** La ventana de agregar y editar (`09` design.md §5): al editar, la clase no se cambia y no hay precio. */
export function useSubscriptionForm(subscription: Subscription | null, today: string) {
  const [values, setValues] = useState<SubscriptionFormValues>(() => initialValues(subscription, today));

  function change(changes: Partial<SubscriptionFormValues>): void {
    setValues((current) => ({ ...current, ...changes }));
  }

  return {
    values,
    change,
    /** Lo que se manda al agregar; sin clase elegida no hay nada para mandar. */
    added(): SubscriptionFormInput | null {
      if (values.kind === "renewing") {
        const { name, price, currency, periodMonths, nextChargeOn } = values;
        return { kind: "renewing", name, price, currency, periodMonths, nextChargeOn };
      }

      if (values.kind === "prepaid") {
        const { name, description, startedOn, expiresOn } = values;
        return { kind: "prepaid", name, description, startedOn, expiresOn };
      }

      return null;
    },
    edited(): SubscriptionEditFormInput | null {
      if (values.kind === "renewing") {
        const { name, currency, periodMonths, nextChargeOn } = values;
        return { kind: "renewing", name, currency, periodMonths, nextChargeOn };
      }

      const added = this.added();
      return added?.kind === "prepaid" ? added : null;
    },
  };
}
