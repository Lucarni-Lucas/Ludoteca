import type { ReactNode } from "react";

import type { StoreCard } from "@/model/store/stores-overview";

import { storeAbbreviation, useStoreText } from "./store-text";
import styles from "./StoreTile.module.css";

type StoreTileProps = Readonly<{
  card: StoreCard;
  /** Lo que dice cuándo llegó lo último: en Steam, la sincronización. */
  when: string;
  actions: ReactNode;
  /** Lo que la tarjeta suma debajo, como los avisos de Steam. */
  children?: ReactNode;
}>;

/**
 * Una tienda: en PC, una tarjeta con la cantidad grande; en el celu, una fila con todo en un renglón
 * (Escritorio-Tiendas.dc.html y Movil-Tiendas.dc.html).
 */
export function StoreTile({ card, when, actions, children }: StoreTileProps) {
  const text = useStoreText();
  const games = text.games(card.games);

  return (
    <article className={styles.tile} aria-labelledby={`store-${card.store.id}`}>
      <div className={styles.heading}>
        <span aria-hidden="true" className={styles.code}>
          {storeAbbreviation(card.store)}
        </span>
        <div className={styles.headingText}>
          <h3 id={`store-${card.store.id}`} className={styles.name}>
            {card.store.name}
          </h3>
          <p className={styles.detail}>
            {card.via === "account" ? <span className={styles.dot} /> : null}
            <span className={styles.wideOnly}>{text.via(card)}</span>
            <span className={styles.narrowOnly}>{`${games} · ${when}`}</span>
          </p>
        </div>
      </div>
      <div className={`${styles.summary} ${styles.wideOnly}`}>
        <span className={styles.count}>{games}</span>
        <span className={styles.when}>{when}</span>
      </div>
      <div className={styles.actions}>{actions}</div>
      {children}
    </article>
  );
}
