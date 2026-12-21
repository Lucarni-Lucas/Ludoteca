import { useTranslations } from "next-intl";

import { useJournalText } from "@/components/journal/journal-text";
import { InfoNote } from "@/components/ui/InfoNote";
import type { Abandonment } from "@/model/game/library-game";

import styles from "./AbandonNote.module.css";

type AbandonNoteProps = Readonly<{ title: string; abandonment: Abandonment }>;

/**
 * El «i» de un juego abandonado con motivos (`07` design.md §8). Va fuera del link de la tarjeta: no se anidan
 * controles.
 */
export function AbandonNote({ title, abandonment }: AbandonNoteProps) {
  const t = useTranslations("library.card");
  const text = useJournalText();

  return (
    <InfoNote label={t("abandonInfo", { title })} mark="i" buttonClassName={styles.button} markClassName={styles.mark}>
      <p className={styles.summary}>{text.reasons(abandonment.reasons)}</p>
    </InfoNote>
  );
}
