"use client";

import { type ToggleEvent, useEffect, useRef, useState } from "react";

import { placePopover, type PopoverOptions } from "@/components/ui/popover-position";
import { screenScale } from "@/components/ui/screen-scale";

function placeNear(anchor: HTMLElement, popover: HTMLElement, options: PopoverOptions): void {
  const where = placePopover(
    anchor.getBoundingClientRect(),
    popover.getBoundingClientRect(),
    { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight, scale: screenScale() },
    options,
  );

  popover.style.top = `${where.top}px`;
  popover.style.left = `${where.left}px`;
  popover.dataset.placed = "true";
}

/** Un navegador sin la API de popover no tiene ventanita que abrir. */
function supportsPopover(element: HTMLElement | null): element is HTMLElement {
  return element !== null && typeof element.showPopover === "function";
}

/**
 * Un popover nativo pegado a un ancla (`10b1` design.md §5): lo ubica al abrirse y lo sigue si la página se desplaza,
 * cambia de tamaño o el contenido crece. Hasta tener su lugar no lleva `data-placed`, y el CSS no lo muestra.
 */
export function useAnchoredPopover<Anchor extends HTMLElement>({ gap, align, side }: PopoverOptions = {}) {
  const anchor = useRef<Anchor>(null);
  const popover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open || !popover.current) {
      return undefined;
    }

    function follow(): void {
      if (anchor.current && popover.current) {
        placeNear(anchor.current, popover.current, { gap, align, side });
      }
    }

    // jsdom no lo tiene; en los navegadores está desde 2020.
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow);

    follow();
    resized?.observe(popover.current);
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);

    return () => {
      resized?.disconnect();
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [open, gap, align, side]);

  function onToggle(event: ToggleEvent<HTMLDivElement>): void {
    // El evento sube por React: el «?» de adentro de un menú no lo abre ni lo cierra.
    if (event.target !== event.currentTarget) {
      return;
    }

    const opened = event.newState === "open";

    if (!opened) {
      delete event.currentTarget.dataset.placed;
    }

    setOpen(opened);
  }

  function show(): void {
    if (supportsPopover(popover.current) && !popover.current.matches(":popover-open")) {
      popover.current.showPopover();
    }
  }

  function hide(): void {
    if (supportsPopover(popover.current) && popover.current.matches(":popover-open")) {
      popover.current.hidePopover();
    }
  }

  return { anchor, popover, open, onToggle, show, hide };
}
