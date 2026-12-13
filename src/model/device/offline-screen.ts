/** `online` con la página del servidor; `offline` sin señal; `slow` si la página venció el tiempo máximo con señal. */
export type ConnectivityMode = "online" | "offline" | "slow";

/** Los modos en los que se ve la copia y no la página del servidor. */
export type OfflineMode = Exclude<ConnectivityMode, "online">;

/** Qué se pinta sin conexión en cada ruta (`08` design.md §5 y §9). */
export type OfflineScreen =
  | Readonly<{ kind: "library" }>
  | Readonly<{ kind: "check" }>
  | Readonly<{ kind: "game"; gameId: string }>
  | Readonly<{ kind: "notFound" }>
  | Readonly<{ kind: "needsConnection" }>;

const LIBRARY_PATHS: readonly string[] = ["/", "/library", "/offline"];
const CHECK_PATH = "/check";
const GAME_PREFIX = "/games/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Con conexión se prueba cada medio minuto; si la página fue lenta, lo más probable es que responda enseguida. */
const OFFLINE_PROBE_INTERVAL_MS = 30_000;
const SLOW_PROBE_INTERVAL_MS = 10_000;

function gameScreenOf(pathname: string): OfflineScreen | null {
  if (!pathname.startsWith(GAME_PREFIX)) {
    return null;
  }

  const gameId = pathname.slice(GAME_PREFIX.length);
  // Un id mal formado es igual que uno inexistente, como en la ficha con conexión.
  return UUID.test(gameId) ? { kind: "game", gameId } : { kind: "notFound" };
}

export function offlineScreenOf(pathname: string): OfflineScreen {
  if (LIBRARY_PATHS.includes(pathname)) {
    return { kind: "library" };
  }

  if (pathname === CHECK_PATH) {
    return { kind: "check" };
  }

  return gameScreenOf(pathname) ?? { kind: "needsConnection" };
}

/** Si la página de la copia apareció con señal, fue porque la navegación venció el tiempo máximo. */
export function shellMode(onLine: boolean): OfflineMode {
  return onLine ? "slow" : "offline";
}

export function reconnectProbeInterval(mode: OfflineMode): number {
  return mode === "slow" ? SLOW_PROBE_INTERVAL_MS : OFFLINE_PROBE_INTERVAL_MS;
}
