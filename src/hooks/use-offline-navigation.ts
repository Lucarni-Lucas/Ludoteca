"use client";

import { useEffect } from "react";

const MAIN_BUTTON = 0;

/** La ruta interna a la que lleva el clic, o `null` si es un clic que el navegador tiene que manejar como siempre. */
function internalDestination(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== MAIN_BUTTON) {
    return null;
  }

  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }

  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;

  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download")) {
    return null;
  }

  if (anchor.target !== "" && anchor.target !== "_self") {
    return null;
  }

  const url = new URL(anchor.href, window.location.href);
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : null;
}

/**
 * En la página sin conexión, un link interno cambia la URL con `pushState` en lugar de pedirle la ruta al servidor,
 * que sin conexión esperaría hasta fallar y recargaría todo (`08` design.md §5). Next ve el cambio y `usePathname`
 * pinta la otra pantalla al instante; atrás y adelante andan igual.
 */
export function useOfflineNavigation(): void {
  useEffect(() => {
    function onClick(event: MouseEvent): void {
      const destination = internalDestination(event);

      if (destination === null) {
        return;
      }

      // En captura y antes que nadie: el Link de Next no llega a pedir la ruta.
      event.preventDefault();
      event.stopPropagation();
      window.history.pushState(null, "", destination);
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}
