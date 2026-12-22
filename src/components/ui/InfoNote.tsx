"use client";

import { type PointerEvent, type ReactNode, useId } from "react";

import { useAnchoredPopover } from "@/hooks/use-anchored-popover";

import styles from "./InfoNote.module.css";
import type { PopoverOptions } from "./popover-position";

type InfoNoteProps = Readonly<{
  /** Lo que dice el botón a un lector de pantalla: el dibujo o el texto que se ve van ocultos para él. */
  label: string;
  /** Lo que se ve del botón. La ventanita se pega a eso y no a la zona táctil, que es más grande. */
  mark: ReactNode;
  buttonClassName: string;
  markClassName: string;
  placement?: PopoverOptions;
  children: ReactNode;
}>;

/**
 * Una ventanita con un dato: se abre al tocar su botón y, con mouse, al pasar por encima. El contenido está siempre en
 * la página, porque es corto (`07` design.md §8, `10b1` design.md §5).
 */
export function InfoNote({ label, mark, buttonClassName, markClassName, placement, children }: InfoNoteProps) {
  const id = useId();
  const { anchor, popover, onToggle, show, hide } = useAnchoredPopover<HTMLSpanElement>(placement);

  function hover(event: PointerEvent<HTMLButtonElement>, act: () => void): void {
    if (event.pointerType === "mouse") {
      act();
    }
  }

  return (
    <>
      <button
        type="button"
        className={buttonClassName}
        popoverTarget={id}
        // Tocarlo solo abre: con mouse ya se abrió al pasar por encima, y un clic no debe cerrarlo.
        popoverTargetAction="show"
        aria-label={label}
        onPointerEnter={(event) => hover(event, show)}
        onPointerLeave={(event) => hover(event, hide)}
      >
        <span ref={anchor} className={markClassName} aria-hidden="true">
          {mark}
        </span>
      </button>
      <div id={id} ref={popover} popover="auto" className={styles.popover} onToggle={onToggle}>
        {children}
      </div>
    </>
  );
}
