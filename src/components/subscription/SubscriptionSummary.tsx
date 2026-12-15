"use client";

import { useTranslations } from "next-intl";

import type { UpcomingDate } from "@/model/subscription/screen";
import type { CurrencyTotal } from "@/model/subscription/totals";

import { useSubscriptionText } from "./subscription-text";
import styles from "./SubscriptionSummary.module.css";

type SubscriptionSummaryProps = Readonly<{
  totals: readonly CurrencyTotal[];
  nextCharge: UpcomingDate | null;
  nextExpiry: UpcomingDate | null;
  /** El próximo vencimiento cae dentro de los días del aviso: la tarjeta va en ámbar. */
  expirySoon: boolean;
  chargeNoticeDays: number;
  today: string;
}>;

function TotalCard({ total }: Readonly<{ total: CurrencyTotal }>) {
  const t = useTranslations("subscriptions.totals");
  const text = useSubscriptionText();
  const allMissing = total.missingPrices === total.count;

  return (
    <section className={styles.card} aria-label={t("label", { currency: total.currency })}>
      <span className={styles.label}>{t("label", { currency: total.currency })}</span>
      <span className={styles.amount}>{allMissing ? t("noAmount", { currency: total.currency }) : text.price(total.amount, total.currency)}</span>
      <span className={styles.detail}>{total.missingPrices > 0 ? t("missing") : t("count", { count: total.count })}</span>
    </section>
  );
}

/** Arriba de la pantalla: el total por mes de cada moneda, el próximo cobro y el próximo vencimiento (spec). */
export function SubscriptionSummary({ totals, nextCharge, nextExpiry, expirySoon, chargeNoticeDays, today }: SubscriptionSummaryProps) {
  const t = useTranslations("subscriptions");
  const text = useSubscriptionText();

  if (totals.length === 0 && !nextCharge && !nextExpiry) {
    return null;
  }

  return (
    <>
      <div className={styles.cards}>
        {totals.map((total) => (
          <TotalCard key={total.currency} total={total} />
        ))}
        {nextCharge ? (
          <section className={styles.card} aria-label={t("nextCharge.label")}>
            <span className={styles.label}>{t("nextCharge.label")}</span>
            <span className={styles.value}>{t("nextCharge.value", { name: nextCharge.name, date: text.date(nextCharge.date, today) })}</span>
            <span className={styles.detail}>{t("nextCharge.detail", { days: nextCharge.daysLeft, notice: chargeNoticeDays })}</span>
          </section>
        ) : null}
        {nextExpiry ? (
          <section className={expirySoon ? styles.soon : styles.card} aria-label={t("nextExpiry.label")}>
            <span className={styles.label}>{t("nextExpiry.label")}</span>
            <span className={styles.value}>{t("nextCharge.value", { name: nextExpiry.name, date: text.date(nextExpiry.date, today) })}</span>
            <span className={styles.detail}>{t("nextExpiry.detail", { days: nextExpiry.daysLeft })}</span>
          </section>
        ) : null}
      </div>
      {totals.length > 0 ? <p className={styles.note}>{t("totals.note")}</p> : null}
    </>
  );
}
