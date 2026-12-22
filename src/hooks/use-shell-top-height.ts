"use client";

import { useEffect, useRef } from "react";

const SHELL_TOP_HEIGHT = "--shell-top-height";

/**
 * Cuánto mide lo que queda fijo arriba: la franja sin conexión aparece y puede ocupar dos renglones. Va en la página
 * entera y no en el marco, porque las hojas se dibujan afuera de él (`10b1` design.md §4). Hasta medir, vale `tokens.css`.
 */
export function useShellTopHeight<Element extends HTMLElement>() {
  const ref = useRef<Element>(null);

  useEffect(() => {
    const element = ref.current;

    // jsdom no lo tiene; en los navegadores está desde 2020.
    if (!element || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty(SHELL_TOP_HEIGHT, `${element.getBoundingClientRect().height}px`);
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      root.style.removeProperty(SHELL_TOP_HEIGHT);
    };
  }, []);

  return ref;
}
