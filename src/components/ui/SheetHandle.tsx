"use client";

import type { PointerEvent, RefObject } from "react";

import { useCloseRequest } from "@/hooks/use-close-request";

import styles from "./Modal.module.css";

/** Con menos que esto fue un roce: la hoja vuelve a su lugar. */
const CLOSE_DISTANCE_PX = 80;
const OFFSET_PROPERTY = "--sheet-offset";

type SheetHandleProps = Readonly<{ sheet: RefObject<HTMLElement | null>; onClose: () => void }>;

/**
 * La manija de una hoja: arrastrarla para abajo la cierra. No es un botón ni recibe el foco, porque hace lo mismo que
 * la «×» (`10b1` design.md §5).
 */
export function SheetHandle({ sheet, onClose }: SheetHandleProps) {
  useCloseRequest(onClose);

  function startDrag({ pointerId, clientY: start }: PointerEvent<HTMLDivElement>): void {
    const drag = new AbortController();
    const { signal } = drag;

    function distance(event: globalThis.PointerEvent): number {
      return Math.max(0, event.clientY - start);
    }

    function follow(event: globalThis.PointerEvent): void {
      if (event.pointerId === pointerId) {
        sheet.current?.style.setProperty(OFFSET_PROPERTY, `${distance(event)}px`);
      }
    }

    function release(event: globalThis.PointerEvent): void {
      if (event.pointerId !== pointerId) {
        return;
      }

      drag.abort();

      if (event.type === "pointerup" && distance(event) >= CLOSE_DISTANCE_PX) {
        onClose();
      } else {
        sheet.current?.style.removeProperty(OFFSET_PROPERTY);
      }
    }

    // En la ventana y no en la manija: el dedo se va de una manija de 4 px enseguida.
    window.addEventListener("pointermove", follow, { signal });
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
  }

  return <div className={styles.handle} aria-hidden="true" data-sheet-handle="" onPointerDown={startDrag} />;
}
