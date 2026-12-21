import type { ReactNode } from "react";

import styles from "./PageHeader.module.css";

export type PageHeaderProps = Readonly<{
  /** Una línea chica arriba del título: «Tu Lilarka». */
  eyebrow?: string;
  title: string;
  actions?: ReactNode;
}>;

export function PageHeader({ eyebrow, title, actions }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.headings}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <h1 className={styles.title}>{title}</h1>
      </div>
      {actions ? <div className={styles.aside}>{actions}</div> : null}
    </div>
  );
}
