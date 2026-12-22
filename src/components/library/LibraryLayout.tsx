import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/PageHeader";

import styles from "./LibraryLayout.module.css";

type LibraryLayoutProps = Readonly<{
  /** «16 juegos en 7 tiendas…». */
  summary?: ReactNode;
  /** Los controles, fijos debajo de la barra de arriba. */
  bar?: ReactNode;
  children: ReactNode;
}>;

/** El armado de Mis juegos: el mismo con los juegos y mientras llegan. */
export function LibraryLayout({ summary, bar, children }: LibraryLayoutProps) {
  const t = useTranslations("library");

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <PageHeader eyebrow={t("eyebrow")} title={t("title")} />
        {summary ? <div className={styles.summary}>{summary}</div> : null}
      </div>
      {bar}
      <div className={styles.results}>{children}</div>
    </div>
  );
}
