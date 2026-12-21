import type { ReactNode } from "react";

import styles from "./EmptyState.module.css";

type EmptyStateProps = Readonly<{
  /** Un solo dibujo de `components/art/`. */
  art: ReactNode;
  /** Solo si hace falta más que una frase: sin él, la frase va más grande. */
  title?: string;
  text: string;
  /** La acción principal y, si hay, una secundaria. */
  children: ReactNode;
}>;

/** sistema/componentes/EmptyState: qué pasa y qué se puede hacer, cuando no hay nada para mostrar. */
export function EmptyState({ art, title, text, children }: EmptyStateProps) {
  return (
    <section className={`${styles.empty} ${title ? styles.titled : ""}`}>
      <div className={styles.art}>{art}</div>
      {title ? <h2 className={styles.title}>{title}</h2> : null}
      <p className={styles.text}>{text}</p>
      <div className={styles.actions}>{children}</div>
    </section>
  );
}
