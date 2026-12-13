const STANDALONE_QUERY = "(display-mode: standalone)";

type StandaloneNavigator = Navigator & { standalone?: boolean };

/** Abierta desde la app instalada: Chrome y Edge lo dicen con `display-mode`, Safari en iPhone con `navigator.standalone`. */
export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia?.(STANDALONE_QUERY).matches === true || (navigator as StandaloneNavigator).standalone === true;
}

/** Un service worker controla la página: sin él no hay lectura sin conexión. */
export function isServiceWorkerControlled(): boolean {
  return typeof navigator !== "undefined" && Boolean(navigator.serviceWorker?.controller);
}
