"use client";

import { useTranslations } from "next-intl";
import { type PointerEvent, useId, useRef } from "react";

import { useJournalText } from "@/components/journal/journal-text";
import type { Abandonment } from "@/model/game/library-game";

import styles from "./AbandonNote.module.css";

type AbandonNoteProps = Readonly<{ title: string; abandonment: Abandonment }>;

/**
 * El «i» de un juego abandonado con motivo o nota (`07` design.md §8). Es el popover nativo, como `HelpTip`: se
 * abre al tocarlo y, con mouse, al pasar por encima. Va fuera del link de la tarjeta: no se anidan controles.
 */
export function AbandonNote({ title, abandonment }: AbandonNoteProps) {
  const t = useTranslations("library.card");
  const text = useJournalText();
  const id = useId();
  const popover = useRef<HTMLDivElement>(null);
  const summary = text.abandonDetails(abandonment);

  function hover(event: PointerEvent<HTMLButtonElement>, open: boolean): void {
    const element = popover.current;

    // Un navegador sin la API de popover no tiene ventanita que abrir.
    if (event.pointerType !== "mouse" || !element || typeof element.showPopover !== "function") {
      return;
    }

    const shown = element.matches(":popover-open");

    if (open && !shown) {
      element.showPopover();
    } else if (!open && shown) {
      element.hidePopover();
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.button}
        popoverTarget={id}
        // Tocarlo solo abre: con mouse ya se abrió al pasar por encima, y un clic no debe cerrarlo.
        popoverTargetAction="show"
        aria-label={t("abandonInfo", { title })}
        onPointerEnter={(event) => hover(event, true)}
        onPointerLeave={(event) => hover(event, false)}
      >
        <span className={styles.mark} aria-hidden="true">
          i
        </span>
      </button>
      <div id={id} ref={popover} popover="auto" className={styles.popover}>
        {summary ? <p className={styles.summary}>{summary}</p> : null}
        {abandonment.note ? <p className={styles.note}>{abandonment.note}</p> : null}
      </div>
    </>
  );
}
