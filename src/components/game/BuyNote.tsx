import { useTranslations } from "next-intl";

import { latestPriceSeen, type PriceSeen } from "@/model/game/price-seen";

import styles from "./BuyNote.module.css";
import { usePriceSeenText } from "./price-seen-text";

type BuyNoteProps = Readonly<{ prices: readonly PriceSeen[] }>;

/**
 * «Dónde comprarlo: Steam · ARS 1000» en la tarjeta de la biblioteca. Es texto dentro del link de la tarjeta, no un
 * link aparte: no se anidan links (`06` design.md §1).
 */
export function BuyNote({ prices }: BuyNoteProps) {
  const t = useTranslations("game.buy");
  const text = usePriceSeenText();
  const latest = latestPriceSeen(prices);

  if (!latest) {
    return null;
  }

  return (
    <span className={styles.note}>
      <span className={styles.label}>{t("title")}:</span> {text.short(latest)}
    </span>
  );
}
