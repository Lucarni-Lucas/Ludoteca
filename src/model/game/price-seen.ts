import type { Copy } from "../copy/copy";
import { isOwned } from "../copy/ownership";
import { assertCurrencyCode } from "./currency";
import { PriceCurrencyMissingError, PriceSeenDateInFutureError } from "./price-seen-errors";
import { compareText } from "./sort";

/** Dónde vio el usuario un juego que no tiene. Solo la tienda es obligatoria. */
export type PriceSeen = Readonly<{
  id: string;
  storeId: string;
  storeName: string;
  url: string | null;
  price: number | null;
  currency: string | null;
  seenOn: string;
  addedAt: string;
}>;

/** Lo que escribe el usuario, todavía sin validar; la tienda va aparte porque la resuelve el servicio. */
export type PriceSeenDetails = Readonly<{
  url: string | null;
  price: number | null;
  currency: string | null;
  seenOn: string | null;
}>;

export type ValidPriceSeen = Readonly<{
  url: string | null;
  price: number | null;
  currency: string | null;
  seenOn: string;
}>;

/** Lo validado, con la tienda ya resuelta: lo que se guarda. */
export type NewPriceSeen = ValidPriceSeen & Readonly<{ storeId: string }>;

/** Hasta acá el precio se considera actual (spec «Aviso de precio viejo»). */
export const FRESH_PRICE_DAYS = 30;
const MONTHS_PER_YEAR = 12;
const MS_PER_DAY = 86_400_000;
const CENTS_DIGITS = 2;

function currencyOf(details: PriceSeenDetails): string | null {
  if (details.price === null) {
    // Una moneda sola no dice nada: se descarta.
    return null;
  }

  if (!details.currency) {
    throw new PriceCurrencyMissingError();
  }

  return assertCurrencyCode(details.currency);
}

/** Va antes de resolver la tienda: una tienda «Otra» no debe quedar creada si lo anotado no se guarda. */
export function validatePriceSeen(details: PriceSeenDetails, today: string): ValidPriceSeen {
  const currency = currencyOf(details);
  const seenOn = details.seenOn ?? today;

  if (seenOn > today) {
    throw new PriceSeenDateInFutureError();
  }

  return { url: details.url, price: details.price, currency, seenOn };
}

/** Lo más reciente primero: por el día en que se vio y, si empatan, por cuándo se anotó. */
export function comparePricesSeen(a: PriceSeen, b: PriceSeen): number {
  return compareText(b.seenOn, a.seenOn) || compareText(b.addedAt, a.addedAt);
}

export function latestPriceSeen(list: readonly PriceSeen[]): PriceSeen | null {
  return list.toSorted(comparePricesSeen)[0] ?? null;
}

type BuyCandidate = Readonly<{ copies: readonly Copy[]; pricesSeen?: readonly PriceSeen[] }>;

/** Un juego Familia o Suscripción también lo muestra: no es tuyo. */
export function showsWhereToBuy(game: BuyCandidate): boolean {
  return !isOwned(game.copies) && (game.pricesSeen?.length ?? 0) > 0;
}

export type PriceAge = Readonly<{ unit: "months" | "years"; count: number }>;

function dayNumber(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / MS_PER_DAY;
}

/** Meses calendario enteros entre dos días `AAAA-MM-DD`. */
function wholeMonths(from: string, to: string): number {
  const [fromYear, fromMonth, fromDay] = from.split("-").map(Number);
  const [toYear, toMonth, toDay] = to.split("-").map(Number);
  const months = (toYear - fromYear) * MONTHS_PER_YEAR + (toMonth - fromMonth);
  return toDay < fromDay ? months - 1 : months;
}

/** `null` si el precio sigue siendo actual; si no, hace cuánto se vio, en meses o, desde los 12, en años. */
export function priceAge(seenOn: string, today: string): PriceAge | null {
  if (dayNumber(today) - dayNumber(seenOn) <= FRESH_PRICE_DAYS) {
    return null;
  }

  const months = Math.max(1, wholeMonths(seenOn, today));

  return months < MONTHS_PER_YEAR
    ? { unit: "months", count: months }
    : { unit: "years", count: Math.floor(months / MONTHS_PER_YEAR) };
}

export type PriceParts = Readonly<{ whole: string; cents: string }>;

/** Sin `Intl`, por la hidratación: el separador decimal lo pone cada idioma y no lleva separador de miles. */
export function priceParts(price: number): PriceParts {
  const [whole, cents] = price.toFixed(CENTS_DIGITS).split(".");
  return { whole, cents: Number(cents) === 0 ? "" : cents };
}

/** «ARS 1000», «USD 12,50»: el separador decimal sale del catálogo de cada idioma. */
export function formatMoney(price: number, currency: string, decimalSeparator: string): string {
  const parts = priceParts(price);
  const amount = parts.cents ? `${parts.whole}${decimalSeparator}${parts.cents}` : parts.whole;
  return `${currency} ${amount}`;
}
