// Ruta relativa, como el resto de lo que importa el service worker: lo compila esbuild sin los alias de Next.
import { APP_NAME } from "../shared/app-name";

// Lo que decide el service worker con una notificación, como funciones puras para probarlas sin service worker
// (`09` design.md §10), igual que `sw-routes.ts`.

/** La página de Epic de un juego: lo único de afuera de la app que una notificación puede abrir. */
const EPIC_STORE_PREFIX = "https://store.epicgames.com/";
const APP_ICON_PATH = "/icon/192";
const HOME_PATH = "/";
// Un aviso que no se pudo leer igual se muestra: el nombre de la app no se traduce.
const FALLBACK_TITLE = APP_NAME;
const FALLBACK_TAG = "ludoteca";

export type NotificationToShow = Readonly<{
  title: string;
  options: Readonly<{ body: string; tag: string; icon: string; data: Readonly<{ url: string }> }>;
}>;

type PushContent = Readonly<{ title: string; body: string; url: string; tag: string }>;

function isPushContent(value: unknown): value is PushContent {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return ["title", "body", "url", "tag"].every((field) => typeof record[field] === "string");
}

function parse(text: string | null): PushContent | null {
  if (text === null) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(text);
    return isPushContent(value) ? value : null;
  } catch {
    // Un contenido que no es JSON no rompe nada: se muestra el aviso genérico.
    return null;
  }
}

/** Una ruta de la app o la página del juego en Epic; cualquier otra cosa abre la app. */
export function safeTarget(url: string, origin: string): string {
  if (url.startsWith(EPIC_STORE_PREFIX)) {
    return url;
  }

  return url.startsWith("/") && !url.startsWith("//") ? `${origin}${url}` : `${origin}${HOME_PATH}`;
}

export function notificationFromPush(text: string | null, origin: string): NotificationToShow {
  const content = parse(text);

  return {
    title: content?.title ?? FALLBACK_TITLE,
    options: {
      body: content?.body ?? "",
      tag: content?.tag ?? FALLBACK_TAG,
      icon: APP_ICON_PATH,
      data: { url: safeTarget(content?.url ?? HOME_PATH, origin) },
    },
  };
}

/** Lo que abre una notificación al tocarla; si sus datos no sirven, la app. */
export function urlToOpen(data: unknown, origin: string): string {
  const url = typeof data === "object" && data !== null ? (data as Record<string, unknown>).url : undefined;
  return typeof url === "string" ? safeTarget(url, origin) : `${origin}${HOME_PATH}`;
}

/** Una ruta de la app se abre en una ventana de la app que ya esté abierta; la página de Epic, en una nueva. */
export function opensInApp(url: string, origin: string): boolean {
  return new URL(url).origin === origin;
}
