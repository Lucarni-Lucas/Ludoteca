"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { type OfflineMode, reconnectProbeInterval, shellMode } from "@/model/device/offline-screen";

/** Un pedido chico que no toca la base: si responde, la página de verdad también. */
export const PROBE_URL = "/manifest.webmanifest";

export type ReconnectProbeDeps = Readonly<{
  probe: () => Promise<boolean>;
  reload: () => void;
}>;

async function probeServer(): Promise<boolean> {
  try {
    const response = await fetch(PROBE_URL, { cache: "no-store" });
    return response.ok;
  } catch {
    // Sin respuesta: sigue sin conexión, y se vuelve a probar en el próximo intervalo.
    return false;
  }
}

function defaultDeps(): ReconnectProbeDeps {
  return { probe: probeServer, reload: () => window.location.reload() };
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function readOnLine(): boolean {
  return navigator.onLine;
}

// El HTML de /offline se arma en el servidor sin datos: lo que diga acá no llega a verse.
function readServerOnLine(): boolean {
  return false;
}

function isVisible(): boolean {
  return document.visibilityState === "visible";
}

type Prober = Readonly<{ start(): void; reschedule(): void; stop(): void }>;

/** Vive mientras la página: un cambio de modo reprograma el intervalo sin descartar una prueba en curso. */
function createProber(deps: ReconnectProbeDeps, currentMode: () => OfflineMode): Prober {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let probing = false;

  const clear = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const schedule = () => {
    clear();

    if (!stopped) {
      timer = setTimeout(() => void probeNow(), reconnectProbeInterval(currentMode()));
    }
  };

  async function probeNow(): Promise<void> {
    clear();

    // Con la pestaña oculta no se prueba: se retoma al volver a ella.
    if (stopped || probing || !isVisible()) {
      return;
    }

    probing = true;
    const answered = await deps.probe();
    probing = false;

    if (stopped) {
      return;
    }

    if (answered) {
      deps.reload();
    } else {
      schedule();
    }
  }

  const probeIfVisible = () => {
    if (isVisible()) {
      void probeNow();
    }
  };

  return {
    start() {
      schedule();
      window.addEventListener("online", probeIfVisible);
      document.addEventListener("visibilitychange", probeIfVisible);
    },
    reschedule() {
      if (!probing) {
        schedule();
      }
    },
    stop() {
      stopped = true;
      clear();
      window.removeEventListener("online", probeIfVisible);
      document.removeEventListener("visibilitychange", probeIfVisible);
    },
  };
}

/**
 * El modo de la página sin conexión y la vuelta de la conexión (`08` design.md §5): prueba al volver la señal, al
 * volver a la pestaña y cada cierto tiempo mientras está visible; si el servidor responde, recarga la página.
 * Con `navigator.onLine` verdadero la página apareció por lenta: se prueba más seguido.
 */
export function useReconnectProbe(overrides: Partial<ReconnectProbeDeps> = {}): OfflineMode {
  const [deps] = useState<ReconnectProbeDeps>(() => ({ ...defaultDeps(), ...overrides }));
  const mode = shellMode(useSyncExternalStore(subscribe, readOnLine, readServerOnLine));
  const modeRef = useRef(mode);
  const prober = useRef<Prober | null>(null);

  useEffect(() => {
    const current = createProber(deps, () => modeRef.current);
    prober.current = current;
    current.start();
    return () => current.stop();
  }, [deps]);

  useEffect(() => {
    modeRef.current = mode;
    prober.current?.reschedule();
  }, [mode]);

  return mode;
}
