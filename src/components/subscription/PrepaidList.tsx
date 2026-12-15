"use client";

import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import type { PrepaidView } from "@/model/subscription/screen";

import { SubscriptionGames } from "./SubscriptionGames";
import { useSubscriptionText } from "./subscription-text";
import styles from "./SubscriptionLists.module.css";

type PrepaidListProps = Readonly<{
  views: readonly PrepaidView[];
  canLink: boolean;
  today: string;
  gameHref: (gameId: string) => string;
  onLink: (view: PrepaidView) => void;
  onEdit: (view: PrepaidView) => void;
}>;

const PERCENT = 100;

/** Una barra con lo que queda; «Vence pronto» y la barra en ámbar dentro de los días del aviso (spec «Vence pronto»). */
export function PrepaidList({ views, canLink, today, gameHref, onLink, onEdit }: PrepaidListProps) {
  const t = useTranslations("subscriptions");
  const text = useSubscriptionText();

  if (views.length === 0) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="prepaid-title">
      <div className={styles.heading}>
        <h2 id="prepaid-title" className={styles.title}>
          {t("prepaid.title")}
        </h2>
        <span className={styles.aside}>{t("prepaid.notCounted")}</span>
      </div>
      <div className={styles.cards}>
        {views.map(({ subscription, games, progress }) => {
          const percent = Math.round(progress.remaining * PERCENT);

          return (
            <article key={subscription.id} className={progress.soon ? styles.cardSoon : styles.card} aria-label={subscription.name}>
              <div className={styles.cardTop}>
                <h3 className={styles.cardName}>{subscription.name}</h3>
                {progress.soon ? <span className={styles.badge}>{t("prepaid.soon")}</span> : null}
              </div>
              {subscription.description ? <span className={styles.what}>{subscription.description}</span> : null}
              <div
                className={styles.bar}
                role="meter"
                aria-label={t("prepaid.remaining", { name: subscription.name })}
                aria-valuemin={0}
                aria-valuemax={PERCENT}
                aria-valuenow={percent}
              >
                <span className={progress.soon ? styles.fillSoon : styles.fill} style={{ width: `${percent}%` }} />
              </div>
              <span className={styles.left}>
                {t("prepaid.left", { date: text.date(subscription.expiresOn, today), days: progress.daysLeft })}
              </span>
              <SubscriptionGames games={games} canLink={canLink} gameHref={gameHref} onLink={() => onLink({ subscription, games, progress })} />
              <div className={styles.actions}>
                <button type="button" className={controls.ghost} onClick={() => onEdit({ subscription, games, progress })}>
                  {t("edit")}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
