import { useTranslations } from "next-intl";

import { useDateFormat } from "@/i18n/dates";
import { type PriceSeen, priceAge, priceParts } from "@/model/game/price-seen";

const SEPARATOR = " · ";

/** Pone en palabras lo anotado: «ARS 1000», «Visto el 5 nov» y el aviso de precio viejo (`06` design.md §11). */
export function usePriceSeenText() {
  const t = useTranslations("game.buy");
  const { dayMonth } = useDateFormat();

  /** Sin `Intl`, por la hidratación: el separador decimal sale del catálogo, sin separador de miles. */
  function price(value: number, currency: string): string {
    const parts = priceParts(value);
    const amount = parts.cents ? `${parts.whole}${t("decimalSeparator")}${parts.cents}` : parts.whole;
    return `${currency} ${amount}`;
  }

  function priced(seen: PriceSeen): string | null {
    return seen.price === null || seen.currency === null ? null : price(seen.price, seen.currency);
  }

  return {
    price,
    priced,
    /** «Steam · ARS 1000», o solo la tienda: lo que entra en la tarjeta. */
    short(seen: PriceSeen): string {
      const amount = priced(seen);
      return amount ? `${seen.storeName}${SEPARATOR}${amount}` : seen.storeName;
    },
    /** «Steam · ARS 1000 · Visto el 5 nov»; sin precio, solo la tienda. */
    line(seen: PriceSeen): string {
      const amount = priced(seen);
      return amount ? [seen.storeName, amount, t("seenOn", { date: dayMonth(seen.seenOn) })].join(SEPARATOR) : seen.storeName;
    },
    seenOn: (seen: PriceSeen): string => t("seenOn", { date: dayMonth(seen.seenOn) }),
    /** Solo si tiene precio y se vio hace más de 30 días. */
    age(seen: PriceSeen, today: string): string | null {
      if (seen.price === null) {
        return null;
      }

      const age = priceAge(seen.seenOn, today);

      if (!age) {
        return null;
      }

      return t(age.unit === "months" ? "ageMonths" : "ageYears", { count: age.count });
    },
  };
}
