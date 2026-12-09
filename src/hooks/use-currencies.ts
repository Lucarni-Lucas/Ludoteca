"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";

import { type CurrencyOption, orderCurrencies, PREFERRED_CURRENCIES } from "@/model/game/currency";

type CurrencyIntl = Readonly<{
  supportedValuesOf?: (key: "currency") => string[];
  DisplayNames: typeof Intl.DisplayNames;
}>;

/** En castellano los nombres de las monedas vienen en minúscula («peso argentino»): la lista los muestra como nombre propio. */
function displayName(names: Intl.DisplayNames, code: string, locale: string): string {
  const name = names.of(code) ?? code;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

/**
 * Todas las monedas que conoce el navegador, con su nombre en el idioma de la interfaz. Sin `supportedValuesOf`
 * (Safari anterior a 15.4), quedan ARS y USD (`06` design.md §12).
 */
export function currencyOptions(locale: string, intl: CurrencyIntl = Intl): readonly CurrencyOption[] {
  const codes = typeof intl.supportedValuesOf === "function" ? intl.supportedValuesOf("currency") : PREFERRED_CURRENCIES;
  const names = new intl.DisplayNames([locale], { type: "currency" });

  return orderCurrencies(codes.map((code) => ({ code, name: displayName(names, code, locale) })));
}

/** La lista se arma recién cuando se va a mostrar: sale de `Intl` y no pasa por el render del servidor. */
export function useCurrencies(active: boolean): readonly CurrencyOption[] {
  const locale = useLocale();
  return useMemo(() => (active ? currencyOptions(locale) : []), [active, locale]);
}

/** El nombre de la moneda elegida, también del navegador. */
export function useCurrencyName(code: string | null): string | null {
  const locale = useLocale();
  return useMemo(
    () => (code ? displayName(new Intl.DisplayNames([locale], { type: "currency" }), code, locale) : null),
    [code, locale],
  );
}
