"use client";

import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import type { EndedView } from "@/model/subscription/screen";

import { useSubscriptionText } from "./subscription-text";
import styles from "./SubscriptionLists.module.css";

type EndedListProps = Readonly<{
  views: readonly EndedView[];
  busy: boolean;
  onReactivate: (view: EndedView) => void;
}>;

/** «Game Pass · hasta jun 2023 · 1 juego que ya no tenés», con «Reactivar» (`09` design.md §6). */
export function EndedList({ views, busy, onReactivate }: EndedListProps) {
  const t = useTranslations("subscriptions.ended");
  const text = useSubscriptionText();

  if (views.length === 0) {
    return null;
  }

  return (
    <section className={styles.ended} aria-labelledby="ended-title">
      <h2 id="ended-title" className={styles.endedTitle}>
        {t("title")}
      </h2>
      {views.map((view) => (
        <div key={view.subscription.id} className={styles.endedRow}>
          <span className={styles.endedText}>
            <span className={styles.endedName}>
              {t("until", { name: view.subscription.name, date: text.monthYear(view.subscription.endedOn ?? "") })}
            </span>
            <span className={styles.what}>{t("lostGames", { count: view.lostGames })}</span>
          </span>
          <button
            type="button"
            className={controls.secondary}
            disabled={busy}
            aria-label={`${t("reactivate")}: ${view.subscription.name}`}
            onClick={() => onReactivate(view)}
          >
            {t("reactivate")}
          </button>
        </div>
      ))}
    </section>
  );
}
