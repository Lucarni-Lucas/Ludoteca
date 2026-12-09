import Link from "next/link";
import { useTranslations } from "next-intl";

import { usePriceSeenText } from "@/components/game/price-seen-text";
import controls from "@/components/ui/controls.module.css";
import type { PriceSeen } from "@/model/game/price-seen";

import styles from "./CheckBuy.module.css";

type CheckBuyProps = Readonly<{
  gameId: string;
  /** Lo anotado más recientemente. */
  seen: PriceSeen;
  today: string;
}>;

/** «Dónde comprarlo» en un resultado: se edita y se borra en la ficha (`06` design.md §11). */
export function CheckBuy({ gameId, seen, today }: CheckBuyProps) {
  const t = useTranslations("game.buy");
  const text = usePriceSeenText();
  const amount = text.priced(seen);
  const age = text.age(seen, today);

  return (
    <div className={styles.buy}>
      <span className={styles.label}>{t("title")}</span>
      <div className={styles.main}>
        <span className={styles.store}>{seen.storeName}</span>
        {amount ? <span className={styles.price}>{amount}</span> : null}
      </div>
      {amount ? <span className={styles.seen}>{text.seenOn(seen)}</span> : null}
      {age ? <span className={styles.seen}>{age}</span> : null}
      <div className={styles.actions}>
        {seen.url ? (
          <a href={seen.url} target="_blank" rel="noopener noreferrer" className={controls.primary}>
            {t("goToStore")}
          </a>
        ) : null}
        <Link href={`/games/${gameId}#buy`} className={controls.secondary}>
          {t("edit")}
        </Link>
      </div>
    </div>
  );
}
