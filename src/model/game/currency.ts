import { normalizeText } from "./normalize-text";
import { InvalidCurrencyError } from "./price-seen-errors";
import { compareText } from "./sort";

/** Las que más se usan acá van primero en la lista. */
export const PREFERRED_CURRENCIES: readonly string[] = ["ARS", "USD"];

/** El nombre sale del navegador, en el idioma de la interfaz: «Peso argentino». */
export type CurrencyOption = Readonly<{ code: string; name: string }>;

const CURRENCY_CODE = /^[A-Z]{3}$/;

function preferredRank(code: string): number {
  const index = PREFERRED_CURRENCIES.indexOf(code);
  return index === -1 ? PREFERRED_CURRENCIES.length : index;
}

/** ARS y USD primero; el resto, por código. */
export function orderCurrencies(options: readonly CurrencyOption[]): readonly CurrencyOption[] {
  return options.toSorted((a, b) => preferredRank(a.code) - preferredRank(b.code) || compareText(a.code, b.code));
}

/** «euro» encuentra «EUR · Euro»: busca por código o por nombre, sin mayúsculas ni acentos. */
export function matchesCurrency(option: CurrencyOption, query: string): boolean {
  const text = normalizeText(query);
  return normalizeText(option.code).includes(text) || normalizeText(option.name).includes(text);
}

/** El servidor no conoce la lista del navegador: solo exige el formato ISO 4217 de tres letras. */
export function assertCurrencyCode(code: string): string {
  if (!CURRENCY_CODE.test(code)) {
    throw new InvalidCurrencyError();
  }

  return code;
}
