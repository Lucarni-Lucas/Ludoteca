"use client";

import { useState } from "react";

import { OTHER_STORE } from "@/components/copy/StoreSelect";
import type { PriceSeen } from "@/model/game/price-seen";

/** Lo que manda el diálogo de «Dónde comprarlo»; la forma la valida la acción y las reglas, el modelo. */
export type PriceSeenFormValues = Readonly<{
  storeId: string;
  otherStoreName: string;
  url: string;
  price: string;
  currency: string;
  seenOn: string;
}>;

function initialValues(seen: PriceSeen | null): PriceSeenFormValues {
  return {
    storeId: seen?.storeId ?? "",
    otherStoreName: "",
    url: seen?.url ?? "",
    price: seen === null || seen.price === null ? "" : String(seen.price),
    currency: seen?.currency ?? "",
    seenOn: seen?.seenOn ?? "",
  };
}

/**
 * Al editar, cambiar el precio o la moneda sin tocar la fecha la pasa a hoy: un precio nuevo se vio hoy, y así
 * desaparece el aviso de precio viejo (`06` design.md §11). La fecha sigue editable.
 */
export function usePriceSeenForm(seen: PriceSeen | null, today: string) {
  const [values, setValues] = useState<PriceSeenFormValues>(() => initialValues(seen));
  const [dateTouched, setDateTouched] = useState(false);

  function change(changes: Partial<PriceSeenFormValues>): void {
    setValues((current) => ({ ...current, ...changes }));
  }

  function changePriceOrCurrency(changes: Pick<Partial<PriceSeenFormValues>, "price" | "currency">): void {
    const refreshDate = seen !== null && !dateTouched;
    change(refreshDate ? { ...changes, seenOn: today } : changes);
  }

  return {
    values,
    setStore: (storeId: string) => change({ storeId }),
    setOtherStoreName: (otherStoreName: string) => change({ otherStoreName }),
    setUrl: (url: string) => change({ url }),
    setPrice: (price: string) => changePriceOrCurrency({ price }),
    setCurrency: (currency: string) => changePriceOrCurrency({ currency }),
    setSeenOn(seenOn: string): void {
      setDateTouched(true);
      change({ seenOn });
    },
    /** Con «Otra» va solo el nombre escrito, y si no, solo el id de la tienda, como las copias. */
    submitted(): PriceSeenFormValues {
      const isOther = values.storeId === OTHER_STORE;
      return {
        ...values,
        storeId: isOther ? "" : values.storeId,
        otherStoreName: isOther ? values.otherStoreName : "",
      };
    },
  };
}
