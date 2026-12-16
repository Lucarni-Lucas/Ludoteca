"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import controls from "@/components/ui/controls.module.css";
import type { RenewingView } from "@/model/subscription/screen";

import { SubscriptionGames } from "./SubscriptionGames";
import { useSubscriptionText } from "./subscription-text";
import styles from "./SubscriptionLists.module.css";

type RenewingListProps = Readonly<{
  views: readonly RenewingView[];
  canLink: boolean;
  today: string;
  gameHref: (gameId: string) => string;
  onPriceChange: (id: string, price: string) => void;
  onLink: (view: RenewingView) => void;
  onEdit: (view: RenewingView) => void;
}>;

/** El precio se cambia en la lista y se guarda al salir del campo, como en el diseño (`09` design.md §5). */
function PriceField({ view, onPriceChange }: Readonly<{ view: RenewingView; onPriceChange: RenewingListProps["onPriceChange"] }>) {
  const t = useTranslations("subscriptions");
  const hintId = useId();
  const { subscription } = view;
  const saved = subscription.price === null ? "" : String(subscription.price);
  const [value, setValue] = useState(saved);

  return (
    <div className={styles.priceField}>
      <label className={styles.price}>
        <span className={styles.currency} aria-hidden="true">
          {subscription.currency}
        </span>
        <input
          className={styles.priceInput}
          type="text"
          inputMode="decimal"
          aria-label={t("renewing.priceLabel", { name: subscription.name, currency: subscription.currency })}
          aria-describedby={hintId}
          placeholder={t("renewing.pricePlaceholder")}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => {
            if (value.trim() !== saved) {
              onPriceChange(subscription.id, value);
            }
          }}
        />
      </label>
      <span id={hintId} className={styles.hint}>
        {t("priceHint")}
      </span>
    </div>
  );
}

export function RenewingList({ views, canLink, today, gameHref, onPriceChange, onLink, onEdit }: RenewingListProps) {
  const t = useTranslations("subscriptions");
  const text = useSubscriptionText();

  if (views.length === 0) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="renewing-title">
      <h2 id="renewing-title" className={styles.title}>
        {t("renewing.title")}
      </h2>
      <div className={styles.rows}>
        {views.map((view) => (
          <article key={view.subscription.id} className={styles.row} aria-label={view.subscription.name}>
            <div className={styles.who}>
              <p className={styles.name}>{view.subscription.name}</p>
              <p className={styles.period}>{t(`renewing.period.${view.subscription.periodMonths}`)}</p>
            </div>
            <PriceField key={view.subscription.price ?? "sin-precio"} view={view} onPriceChange={onPriceChange} />
            <span className={styles.next}>{t("renewing.charges", { date: text.date(view.subscription.nextChargeOn, today) })}</span>
            <div className={styles.extra}>
              <div>
                <SubscriptionGames games={view.games} canLink={canLink} gameHref={gameHref} onLink={() => onLink(view)} />
              </div>
              <div className={styles.actions}>
                <button type="button" className={controls.ghost} onClick={() => onEdit(view)}>
                  {t("edit")}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
