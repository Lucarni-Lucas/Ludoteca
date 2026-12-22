"use client";

import { useEffect, useRef } from "react";

/** TypeScript todavía no trae `CloseWatcher`. */
type CloseWatcherLike = EventTarget & Readonly<{ destroy: () => void }>;
type WindowWithCloseWatcher = Window & Readonly<{ CloseWatcher?: new () => CloseWatcherLike }>;

/**
 * El botón de volver del celu cierra lo que está abierto en vez de salir de la pantalla. Donde el navegador no tiene
 * `CloseWatcher` (iPhone, Firefox), volver sigue saliendo.
 */
export function useCloseRequest(onClose: () => void): void {
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const { CloseWatcher } = window as WindowWithCloseWatcher;

    if (!CloseWatcher) {
      return undefined;
    }

    const watcher = new CloseWatcher();
    watcher.addEventListener("close", () => close.current());

    return () => watcher.destroy();
  }, []);
}
