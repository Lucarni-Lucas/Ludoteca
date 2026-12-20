"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { useSettingsPage } from "@/hooks/use-active-section";

import styles from "./SettingsNav.module.css";

/**
 * Estados y motivos primero, como el diseño; después Avisos (`09`), Cuenta y Tiendas, que vive en `/stores` y ocupa el
 * lugar de Importar desde que Importar es una sección (`10a`). Las demás opciones del diseño llegan con sus etapas.
 */
export function SettingsNav() {
  const t = useTranslations("settings");
  const page = useSettingsPage();
  const current = (option: typeof page) => (page === option ? "page" : undefined);

  return (
    <nav aria-label={t("nav")} className={styles.nav}>
      <Link href="/settings/statuses" aria-current={current("statuses")} className={styles.link}>
        {t("statusesLink")}
      </Link>
      <Link href="/settings/notices" aria-current={current("notices")} className={styles.link}>
        {t("noticesLink")}
      </Link>
      <Link href="/settings/account" aria-current={current("account")} className={styles.link}>
        {t("account")}
      </Link>
      <Link href="/stores" className={styles.link}>
        {t("stores")}
      </Link>
    </nav>
  );
}
