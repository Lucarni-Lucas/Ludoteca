"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { useSettingsPage } from "@/hooks/use-active-section";

import styles from "./SettingsNav.module.css";

/**
 * Estados y motivos primero, como el diseño; después Cuenta e Importar (que vive en `/import`). Las demás
 * opciones del diseño llegan con sus etapas.
 */
export function SettingsNav() {
  const t = useTranslations("settings");
  const onStatuses = useSettingsPage() === "statuses";

  return (
    <nav aria-label={t("nav")} className={styles.nav}>
      <Link href="/settings/statuses" aria-current={onStatuses ? "page" : undefined} className={styles.link}>
        {t("statusesLink")}
      </Link>
      <Link href="/settings/account" aria-current={onStatuses ? undefined : "page"} className={styles.link}>
        {t("account")}
      </Link>
      <Link href="/import" className={styles.link}>
        {t("import")}
      </Link>
    </nav>
  );
}
