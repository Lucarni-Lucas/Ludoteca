"use client";

import { useTranslations } from "next-intl";

import { Toggle } from "@/components/ui/Toggle";
import { NOTICE_TOGGLES, type NoticeSettings, type NoticeToggle } from "@/model/account/settings";

import styles from "./NoticeSettings.module.css";

type NoticeTogglesSectionProps = Readonly<{
  settings: NoticeSettings;
  pending: boolean;
  onToggle: (toggle: NoticeToggle, on: boolean) => void;
}>;

/** «Qué te avisamos»; «Bajadas de precio» se ve deshabilitado, con «Próximamente» (spec «Interruptores de avisos»). */
export function NoticeTogglesSection({ settings, pending, onToggle }: NoticeTogglesSectionProps) {
  const t = useTranslations("noticeSettings.toggles");

  return (
    <section className={styles.section} aria-labelledby="toggles-title">
      <h3 id="toggles-title" className={styles.sectionTitle}>
        {t("title")}
      </h3>
      {NOTICE_TOGGLES.map((toggle) => (
        <div key={toggle} className={styles.toggle}>
          <Toggle label={t(`${toggle}.title`)} checked={settings[toggle]} disabled={pending} onCheckedChange={(on) => onToggle(toggle, on)} />
          <p className={styles.toggleHelp}>{t(`${toggle}.help`)}</p>
        </div>
      ))}
      <div className={styles.toggle}>
        <Toggle label={t("priceDrops.title")} checked={false} disabled onCheckedChange={() => undefined} />
        <p className={styles.toggleHelp}>{t("priceDrops.help")}</p>
        <span className={styles.soon}>{t("soon")}</span>
      </div>
    </section>
  );
}
