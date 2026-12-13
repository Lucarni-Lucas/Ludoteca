import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import { PlusIcon } from "@/components/ui/icons";
import type { PriceSeen } from "@/model/game/price-seen";

import { usePriceSeenText } from "./price-seen-text";
import styles from "./PriceSeenList.module.css";

const PLUS_ICON_SIZE = 15;

type PriceSeenListProps = Readonly<{
  prices: readonly PriceSeen[];
  today: string;
  onAdd: () => void;
  onEdit: (seen: PriceSeen) => void;
  onRemove: (seen: PriceSeen) => void;
  disabled?: boolean;
}>;

/** Lo anotado de un juego, lo más reciente primero, con el estilo de la lista de copias. */
export function PriceSeenList({ prices, today, onAdd, onEdit, onRemove, disabled = false }: PriceSeenListProps) {
  const t = useTranslations("game.buy");
  const text = usePriceSeenText();

  return (
    <section id="buy" className={styles.section}>
      <h2 className={controls.sectionLabel}>{t("title")}</h2>
      {prices.map((seen) => {
        const age = text.age(seen, today);

        return (
          <div key={seen.id} className={styles.card}>
            <p className={styles.line}>{text.line(seen)}</p>
            {age ? <p className={styles.age}>{age}</p> : null}
            <div className={styles.actions}>
              {seen.url ? (
                <a
                  href={seen.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={controls.ghost}
                  aria-label={t("goToStoreLabel", { store: seen.storeName })}
                >
                  {t("goToStore")}
                </a>
              ) : null}
              <button
                type="button"
                disabled={disabled}
                className={controls.ghost}
                aria-label={t("editLabel", { store: seen.storeName })}
                onClick={() => onEdit(seen)}
              >
                {t("edit")}
              </button>
              <button
                type="button"
                disabled={disabled}
                className={controls.ghost}
                aria-label={t("removeLabel", { store: seen.storeName })}
                onClick={() => onRemove(seen)}
              >
                {t("remove")}
              </button>
            </div>
          </div>
        );
      })}
      <button type="button" disabled={disabled} className={controls.dashed} onClick={onAdd}>
        <PlusIcon size={PLUS_ICON_SIZE} />
        {t("add")}
      </button>
    </section>
  );
}
