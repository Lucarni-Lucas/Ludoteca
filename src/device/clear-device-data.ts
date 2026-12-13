import { COVER_CACHES } from "./cache-names";
import { createOfflineStore, type OfflineStore } from "./offline-store";

type ClearDeviceDataDeps = Readonly<{
  store?: OfflineStore;
  /** `undefined` donde el navegador no tiene Cache Storage (página sin HTTPS). */
  caches?: CacheStorage;
}>;

/**
 * Borra la copia, las fichas guardadas y las portadas (`08` design.md §11). Lo guardado al instalar
 * (`/_next/static` y `/offline`) no tiene datos del usuario y queda.
 */
export async function clearDeviceData({
  store = createOfflineStore(),
  caches = globalThis.caches,
}: ClearDeviceDataDeps = {}): Promise<void> {
  await Promise.all([store.clear(), ...(caches ? COVER_CACHES.map((name) => caches.delete(name)) : [])]);
}
