"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { MAX_NOTICE_DAYS, MIN_NOTICE_DAYS, NOTICE_DAY_FIELDS, type NoticeDayField, type NoticeSettings } from "@/model/account/settings";

import styles from "./NoticeSettings.module.css";

type NoticeDaysSectionProps = Readonly<{
  settings: NoticeSettings;
  onSave: (field: NoticeDayField, days: string) => void;
}>;

function DaysField({ field, saved, hintId, onSave }: Readonly<{ field: NoticeDayField; saved: number; hintId: string; onSave: NoticeDaysSectionProps["onSave"] }>) {
  const t = useTranslations("noticeSettings.days");
  const [value, setValue] = useState(String(saved));

  return (
    <label className={styles.days}>
      <span className={styles.daysLabel}>{t(field)}</span>
      <input
        className={styles.daysInput}
        type="number"
        inputMode="numeric"
        min={MIN_NOTICE_DAYS}
        max={MAX_NOTICE_DAYS}
        aria-describedby={hintId}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => onSave(field, value)}
      />
    </label>
  );
}

/** «Cuándo te avisamos»: se guarda al salir de cada campo (`09` design.md §13). */
export function NoticeDaysSection({ settings, onSave }: NoticeDaysSectionProps) {
  const t = useTranslations("noticeSettings.days");
  const hintId = useId();

  return (
    <section className={styles.section} aria-labelledby="days-title">
      <h3 id="days-title" className={styles.sectionTitle}>
        {t("title")}
      </h3>
      {NOTICE_DAY_FIELDS.map((field) => (
        <DaysField key={`${field}-${settings[field]}`} field={field} saved={settings[field]} hintId={hintId} onSave={onSave} />
      ))}
      <p id={hintId} className={styles.muted}>
        {t("hint")}
      </p>
    </section>
  );
}
