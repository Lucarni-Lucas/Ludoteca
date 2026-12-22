/** Lo manda una página que quedó sin service worker, y lo atiende `src/app/sw.ts`. */
export const CLAIM_PAGES_MESSAGE = "CLAIM_PAGES";

/**
 * El service worker toma las páginas abiertas una sola vez, al activarse. En la primera visita, la que justo se
 * estaba cargando queda afuera hasta la próxima carga completa, y mientras tanto no guarda la copia para usar sin
 * conexión: acá la página le pide que la tome (`10b1` design.md §16).
 */
export async function requestServiceWorkerControl(
  container: ServiceWorkerContainer | undefined = globalThis.navigator?.serviceWorker,
): Promise<void> {
  if (!container || container.controller) {
    return;
  }

  const { active } = await container.ready;

  if (!container.controller) {
    active?.postMessage(CLAIM_PAGES_MESSAGE);
  }
}
