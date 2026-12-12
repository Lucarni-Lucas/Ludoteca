"use client";

import { useTranslations } from "next-intl";
import { type PointerEvent, type ToggleEvent, useEffect, useId, useRef, useState } from "react";

import { useJournalText } from "@/components/journal/journal-text";
import { placePopover } from "@/components/ui/popover-position";
import type { Abandonment } from "@/model/game/library-game";

import styles from "./AbandonNote.module.css";

type AbandonNoteProps = Readonly<{ title: string; abandonment: Abandonment }>;

/** Pega la ventanita al ícono visible, dentro de la pantalla (`07` design.md §8). */
function placeNear(mark: HTMLElement, popover: HTMLElement): void {
  const where = placePopover(mark.getBoundingClientRect(), popover.getBoundingClientRect(), {
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  });

  popover.style.top = `${where.top}px`;
  popover.style.left = `${where.left}px`;
  popover.dataset.placed = "true";
}

/**
 * El «i» de un juego abandonado con motivos (`07` design.md §8). Es el popover nativo, como `HelpTip`: se abre al
 * tocarlo y, con mouse, al pasar por encima. Va fuera del link de la tarjeta: no se anidan controles.
 */
export function AbandonNote({ title, abandonment }: AbandonNoteProps) {
  const t = useTranslations("library.card");
  const text = useJournalText();
  const id = useId();
  const mark = useRef<HTMLSpanElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // Abierta, sigue al ícono si la página se desplaza o cambia de tamaño.
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function follow(): void {
      if (mark.current && popover.current) {
        placeNear(mark.current, popover.current);
      }
    }

    follow();
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);

    return () => {
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [open]);

  function toggle(event: ToggleEvent<HTMLDivElement>): void {
    const opened = event.newState === "open";

    if (!opened) {
      delete event.currentTarget.dataset.placed;
    }

    setOpen(opened);
  }

  function hover(event: PointerEvent<HTMLButtonElement>, show: boolean): void {
    const element = popover.current;

    // Un navegador sin la API de popover no tiene ventanita que abrir.
    if (event.pointerType !== "mouse" || !element || typeof element.showPopover !== "function") {
      return;
    }

    const shown = element.matches(":popover-open");

    if (show && !shown) {
      element.showPopover();
    } else if (!show && shown) {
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
        <span ref={mark} className={styles.mark} aria-hidden="true">
          i
        </span>
      </button>
      <div id={id} ref={popover} popover="auto" className={styles.popover} onToggle={toggle}>
        <p className={styles.summary}>{text.reasons(abandonment.reasons)}</p>
      </div>
    </>
  );
}
