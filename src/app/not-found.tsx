import Link from "next/link";
import { useTranslations } from "next-intl";

import { Ghost } from "@/components/art/Ghost";
import { Slime } from "@/components/art/Slime";
import { Logo } from "@/components/layout/Logo";

import styles from "./not-found.module.css";

/** La pantalla que no existe (PC-NoExiste.html y Celu-NoExiste.html), sin las barras de la app. */
export default function NotFound() {
  const t = useTranslations("nav");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/library" aria-label={t("logo")} className={styles.brand}>
          <Logo />
        </Link>
      </header>
      <main className={styles.main}>
        <div className={styles.content}>
          <div className={styles.art}>
            <Slime />
            <Ghost />
          </div>
          <h1 className={styles.title}>{t("notFound.title")}</h1>
          <p className={styles.text}>{t("notFound.text")}</p>
          <Link href="/library" className={styles.back}>
            {t("notFound.back")}
          </Link>
        </div>
      </main>
    </div>
  );
}
