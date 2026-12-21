import type { ReactNode } from "react";

import { InfoNote } from "@/components/ui/InfoNote";

import styles from "./CardNote.module.css";

type CardNoteProps = Readonly<{ label: string; icon: ReactNode; children: ReactNode }>;

/**
 * El botoncito redondo del renglón de las copias, con su ventanita: el carrito y la «i». Va fuera del link de la
 * tarjeta, porque no se anidan controles (`07` design.md §8).
 */
export function CardNote({ label, icon, children }: CardNoteProps) {
  return (
    <InfoNote label={label} mark={icon} buttonClassName={styles.button} markClassName={styles.mark}>
      {children}
    </InfoNote>
  );
}
