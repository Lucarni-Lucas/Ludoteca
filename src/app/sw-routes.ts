// Reglas del service worker como funciones puras, para probarlas sin un service worker (design.md §4).

/** Más que esto y la navegación se da por perdida: se muestra la copia del dispositivo. */
export const NAVIGATION_TIMEOUT_SECONDS = 6;

export const OFFLINE_PATH = "/offline";

/** Una portada de IGDB pesa unos 20 KB: alcanza para una biblioteca grande sin acercarse a la cuota. */
export const MAX_CACHED_COVERS = 1000;

/** Las respuestas opacas cuentan varios MB cada una para la cuota del navegador. */
export const MAX_CACHED_OTHER_COVERS = 20;

const IGDB_IMAGES_HOST = "images.igdb.com";
const SUPABASE_PUBLIC_OBJECT_PATH = "/storage/v1/object/public/";

export type SwRoute = "navigation" | "covers" | "covers-other" | "network";

export type SwRequest = Readonly<{
  method: string;
  mode: RequestMode;
  destination: RequestDestination;
  url: URL;
  sameOrigin: boolean;
}>;

/** El origen del Storage de Supabase, o `null` si la dirección no se pudo leer al compilar. */
export function storageOriginOf(supabaseUrl: string | undefined): string | null {
  if (!supabaseUrl || !URL.canParse(supabaseUrl)) {
    return null;
  }

  return new URL(supabaseUrl).origin;
}

function isCorsCover(url: URL, storageOrigin: string | null): boolean {
  if (url.hostname === IGDB_IMAGES_HOST) {
    return true;
  }

  return url.origin === storageOrigin && url.pathname.startsWith(SUPABASE_PUBLIC_OBJECT_PATH);
}

/**
 * A qué regla va un pedido. `/_next/static` y `/offline` los atiende antes lo guardado al instalar,
 * así que acá caen en `network`, igual que `/api/*`, las Server Actions y los pedidos RSC.
 */
export function swRouteOf(request: SwRequest, storageOrigin: string | null): SwRoute {
  if (request.method !== "GET") {
    return "network";
  }

  if (request.mode === "navigate") {
    return "navigation";
  }

  if (request.destination !== "image" || request.sameOrigin) {
    return "network";
  }

  return isCorsCover(request.url, storageOrigin) ? "covers" : "covers-other";
}
