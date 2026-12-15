import { useTranslations } from "next-intl";

import { useDateFormat } from "@/i18n/dates";
import { formatMoney } from "@/model/game/price-seen";
import type { SubscriptionGame } from "@/model/subscription/linking";

/** Cuántos juegos se nombran en la línea de una suscripción; el resto va como «y N más». */
const NAMED_GAMES = 3;

/** Los textos que comparten las partes de Suscripciones: precios, fechas y la línea de juegos. */
export function useSubscriptionText() {
  const tBuy = useTranslations("game.buy");
  const { dayMonth, dayMonthYear, monthYear } = useDateFormat();

  return {
    price: (amount: number, currency: string) => formatMoney(amount, currency, tBuy("decimalSeparator")),
    /** «18 nov» en el año de hoy; con el año si es otro: «14 ene 2027». */
    date: (date: string, today: string) => (date.slice(0, 4) === today.slice(0, 4) ? dayMonth(date) : dayMonthYear(date)),
    monthYear,
    /** Los primeros juegos que se nombran y cuántos quedan para «y N más». */
    namedGames(games: readonly SubscriptionGame[]): Readonly<{ named: readonly SubscriptionGame[]; rest: number }> {
      const named = games.slice(0, NAMED_GAMES);
      return { named, rest: games.length - named.length };
    },
  };
}
