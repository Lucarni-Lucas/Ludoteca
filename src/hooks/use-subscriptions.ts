"use client";

import { useState } from "react";

import {
  addSubscriptionAction,
  editSubscriptionAction,
  endSubscriptionAction,
  linkCopiesAction,
  reactivateSubscriptionAction,
  setSubscriptionPriceAction,
} from "@/app/(app)/subscriptions/actions";
import type { SubscriptionEditFormInput, SubscriptionFormInput } from "@/app/(app)/subscriptions/subscription-schemas";
import type { SubscriptionsScreen } from "@/service/subscription/subscription-service";
import type { ActionResult } from "@/shared/action-result";

export type SubscriptionsBusy = "save" | "price" | "end" | "reactivate" | "link" | null;

/**
 * El estado de Suscripciones y sus acciones. Cada acción devuelve la pantalla ya actualizada; lo que se dice en el
 * aviso flotante lo decide la pantalla, que tiene los textos.
 */
export function useSubscriptions(initial: SubscriptionsScreen) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState<SubscriptionsBusy>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function run<T>(kind: Exclude<SubscriptionsBusy, null>, action: () => Promise<ActionResult<T>>, screenOf: (data: T) => SubscriptionsScreen): Promise<T | null> {
    setBusy(kind);
    setErrorMessage(null);
    const result = await action();
    setBusy(null);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return null;
    }

    setView(screenOf(result.data));
    return result.data;
  }

  const same = (screen: SubscriptionsScreen) => screen;

  return {
    view,
    busy,
    errorMessage,
    clearError: () => setErrorMessage(null),

    async add(values: SubscriptionFormInput): Promise<boolean> {
      return (await run("save", () => addSubscriptionAction(values), same)) !== null;
    },

    async edit(id: string, values: SubscriptionEditFormInput): Promise<boolean> {
      return (await run("save", () => editSubscriptionAction(id, values), same)) !== null;
    },

    /** El precio se guarda al salir del campo, sin ventana: devuelve el error para el aviso flotante, o `null`. */
    async setPrice(id: string, price: string): Promise<string | null> {
      setBusy("price");
      const result = await setSubscriptionPriceAction(id, price);
      setBusy(null);

      if (!result.ok) {
        return result.error.message;
      }

      setView(result.data);
      return null;
    },

    async end(id: string): Promise<boolean> {
      return (await run("end", () => endSubscriptionAction(id), same)) !== null;
    },

    async reactivate(id: string, expiresOn: string | null): Promise<boolean> {
      return (await run("reactivate", () => reactivateSubscriptionAction(id, expiresOn), same)) !== null;
    },

    /** Cuántas vinculó, o `null` si falló. */
    async link(id: string, copyIds: readonly string[]): Promise<number | null> {
      const outcome = await run("link", () => linkCopiesAction(id, [...copyIds]), (data) => data.screen);
      return outcome?.linked ?? null;
    },
  };
}
