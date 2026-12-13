import Link from "next/link";
import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";

import styles from "./CheckNoMatch.module.css";

type CheckNoMatchProps = Readonly<{
  query: string;
  /**
   * Sin conexión no hay veredicto: la copia no sabe los otros nombres que IGDB tiene del juego, y Agregar necesita
   * conexión (`08` design.md §10).
   */
  offline?: boolean;
}>;

/** Las dos salidas van a «Agregar juego», que busca en IGDB; la segunda arranca con una copia (`06` design.md §9). */
export function CheckNoMatch({ query, offline = false }: CheckNoMatchProps) {
  const t = useTranslations("check");
  const search = new URLSearchParams({ q: query });
  const elsewhere = new URLSearchParams({ q: query, copy: "new" });

  if (offline) {
    return (
      <section className={styles.panel} aria-label={t("noMatch.title", { query })}>
        <p className={styles.text}>{t("noMatch.offline")}</p>
      </section>
    );
  }

  return (
    <section className={styles.panel} aria-label={t("noMatch.title", { query })}>
      <span className={styles.verdict}>{t("verdicts.none")}</span>
      <h2 className={styles.title}>{t("noMatch.title", { query })}</h2>
      <p className={styles.text}>{t("noMatch.text")}</p>
      <div className={styles.actions}>
        <Link href={`/add?${search.toString()}`} className={`${controls.primary} ${styles.action}`}>
          {t("noMatch.add")}
        </Link>
        <Link href={`/add?${elsewhere.toString()}`} className={`${controls.secondary} ${styles.action}`}>
          {t("noMatch.elsewhere")}
        </Link>
      </div>
    </section>
  );
}
