/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { CacheableResponsePlugin, CacheFirst, ExpirationPlugin, NetworkOnly, type PrecacheEntry, Serwist, type SerwistGlobalConfig } from "serwist";

import { COVERS_CACHE, OTHER_COVERS_CACHE } from "../device/cache-names";
import {
  MAX_CACHED_COVERS,
  MAX_CACHED_OTHER_COVERS,
  NAVIGATION_TIMEOUT_SECONDS,
  OFFLINE_PATH,
  type SwRoute,
  storageOriginOf,
  swRouteOf,
} from "./sw-routes";

// Lo compila esbuild desde src/app/serwist/[path]/route.ts, no Next: no es una ruta de la app.

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    // createSerwistRoute reemplaza este nombre por la lista de /_next/static del build.
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Una respuesta sin CORS llega opaca, con estado 0.
const OPAQUE_STATUS = 0;
const OK_STATUS = 200;

// Lo fija esbuildOptions.define al compilar el service worker.
const storageOrigin = storageOriginOf(process.env.NEXT_PUBLIC_SUPABASE_URL);

function matches(route: SwRoute) {
  return ({ request, url, sameOrigin }: { request: Request; url: URL; sameOrigin: boolean }) =>
    swRouteOf(
      { method: request.method, mode: request.mode, destination: request.destination, url, sameOrigin },
      storageOrigin,
    ) === route;
}

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: matches("navigation"),
      handler: new NetworkOnly({ networkTimeoutSeconds: NAVIGATION_TIMEOUT_SECONDS }),
    },
    {
      matcher: matches("covers"),
      handler: new CacheFirst({
        cacheName: COVERS_CACHE,
        // En modo cors la respuesta no es opaca y ocupa su tamaño real en la cuota.
        fetchOptions: { mode: "cors", credentials: "omit" },
        plugins: [new ExpirationPlugin({ maxEntries: MAX_CACHED_COVERS, purgeOnQuotaError: true })],
      }),
    },
    {
      matcher: matches("covers-other"),
      // Sin CORS la respuesta es opaca (estado 0), y CacheFirst solo guarda las de estado 200 si no se le dice otra cosa.
      handler: new CacheFirst({
        cacheName: OTHER_COVERS_CACHE,
        plugins: [
          new CacheableResponsePlugin({ statuses: [OPAQUE_STATUS, OK_STATUS] }),
          new ExpirationPlugin({ maxEntries: MAX_CACHED_OTHER_COVERS, purgeOnQuotaError: true }),
        ],
      }),
    },
  ],
  fallbacks: {
    entries: [{ url: OFFLINE_PATH, matcher: ({ request }) => request.mode === "navigate" }],
  },
});

serwist.addEventListeners();
