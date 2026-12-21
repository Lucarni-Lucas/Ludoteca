"use client";

import { type FocusEvent, type MouseEvent, type ReactNode, useEffect, useId, useRef } from "react";

import { useAnchoredPopover } from "@/hooks/use-anchored-popover";

import { moveFocusWithArrows, OPTION_SELECTOR } from "./arrow-focus";
import styles from "./Menu.module.css";

/** 8 px debajo de su botón, pegado al borde donde entra. */
const PLACEMENT = { gap: 8, align: "edge" } as const;

const SEARCH_SELECTOR = "[data-menu-search]";
const CHECKED_SELECTOR = `${OPTION_SELECTOR}[aria-checked="true"]`;

export type MenuWidth = "short" | "list" | "range";

type MenuProps = Readonly<{
  /** El nombre de la ventanita para un lector de pantalla. */
  label: string;
  button: ReactNode;
  buttonClassName: string;
  /** Si hace falta decir más que el texto del botón: «Ordenar por: agregados recientemente». */
  buttonLabel?: string;
  /** El filtro tiene algo elegido: el botón se ve prendido. */
  active?: boolean;
  width?: MenuWidth;
  /** Con `preventDefault` no se abre: el orden abre una hoja en el celu. */
  onButtonClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onOpenChange?: (open: boolean) => void;
  /** Recibe cómo cerrarlo, para las opciones que aplican y cierran. */
  children: (close: () => void) => ReactNode;
}>;

/** Con buscador, el foco va ahí; en una lista de una sola opción, a la elegida. */
function firstTarget(menu: HTMLElement): HTMLElement | null {
  return [SEARCH_SELECTOR, CHECKED_SELECTOR, OPTION_SELECTOR]
    .map((selector) => menu.querySelector<HTMLElement>(selector))
    .find((element) => element !== null) ?? null;
}

/**
 * El menú de un botón en la PC, con el popover nativo (`10b1` design.md §5): el navegador lo cierra con Escape o
 * tocando afuera y devuelve el foco al botón. El contenido se dibuja solo mientras está abierto.
 */
export function Menu({
  label,
  button,
  buttonClassName,
  buttonLabel,
  active = false,
  width = "short",
  onButtonClick,
  onOpenChange,
  children,
}: MenuProps) {
  const id = useId();
  const { anchor, popover, open, onToggle, hide } = useAnchoredPopover<HTMLButtonElement>(PLACEMENT);
  const notifyOpen = useRef(onOpenChange);

  useEffect(() => {
    notifyOpen.current = onOpenChange;
  });

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    if (popover.current) {
      firstTarget(popover.current)?.focus();
    }

    notifyOpen.current?.(true);
    return () => notifyOpen.current?.(false);
  }, [open, popover]);

  /** Salir con Tab lo cierra. El botón propio no cuenta: su clic ya lo cierra, y cerrarlo antes lo volvería a abrir. */
  function closeWhenLeaving(event: FocusEvent<HTMLDivElement>): void {
    const next = event.relatedTarget;

    if (next instanceof Node && next !== anchor.current && !event.currentTarget.contains(next)) {
      hide();
    }
  }

  return (
    <>
      <button
        ref={anchor}
        type="button"
        className={buttonClassName}
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={buttonLabel}
        data-active={active ? "true" : undefined}
        onClick={onButtonClick}
      >
        {button}
      </button>
      <div
        id={id}
        ref={popover}
        popover="auto"
        role={open ? "dialog" : undefined}
        aria-label={open ? label : undefined}
        className={`${styles.menu} ${styles[width]}`}
        onToggle={onToggle}
        onBlur={closeWhenLeaving}
        onKeyDown={(event) => moveFocusWithArrows(event, { wrap: true })}
      >
        {open ? children(hide) : null}
      </div>
    </>
  );
}
