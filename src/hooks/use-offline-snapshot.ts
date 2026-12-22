"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { isServiceWorkerControlled, isStandaloneDisplay } from "@/device/display-mode";
import { createOfflineStore, type OfflineStore } from "@/device/offline-store";
import { requestPersistentStorage } from "@/device/persistent-storage";
import { requestServiceWorkerControl } from "@/device/service-worker";
import type { OfflineSnapshot } from "@/model/device/snapshot";
import type { ActionResult } from "@/shared/action-result";
import { logger } from "@/shared/logger";

import { onActionSaved } from "./saved-actions";

export const SNAPSHOT_URL = "/api/offline/snapshot";

/** Varias causas juntas (abrir, volver la conexión, guardar) dan una sola descarga. */
export const SNAPSHOT_COALESCE_MS = 2000;

/** Al navegar, solo si la última descarga es más vieja que esto (`08` design.md §6). */
export const SNAPSHOT_REFRESH_MIN_MS = 5 * 60 * 1000;

export type OfflineSnapshotDeps = Readonly<{
  store: OfflineStore;
  fetchSnapshot: () => Promise<ActionResult<OfflineSnapshot>>;
  isControlled: () => boolean;
  requestControl: () => Promise<void>;
  isStandalone: () => boolean;
  requestPersistent: () => Promise<void>;
}>;

async function fetchOfflineSnapshot(): Promise<ActionResult<OfflineSnapshot>> {
  const response = await fetch(SNAPSHOT_URL, { cache: "no-store" });
  return (await response.json()) as ActionResult<OfflineSnapshot>;
}

function defaultDeps(): OfflineSnapshotDeps {
  return {
    store: createOfflineStore(),
    fetchSnapshot: fetchOfflineSnapshot,
    isControlled: isServiceWorkerControlled,
    requestControl: () => requestServiceWorkerControl(),
    isStandalone: isStandaloneDisplay,
    requestPersistent: requestPersistentStorage,
  };
}

type SnapshotRunner = Readonly<{
  schedule(): void;
  scheduleIfStale(): void;
  dispose(): void;
}>;

function createSnapshotRunner(deps: OfflineSnapshotDeps, onSaved: (savedAt: string) => void): SnapshotRunner {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastStartedAt: number | null = null;
  let persistentRequested = false;
  let disposed = false;

  // Una vez por apertura y solo instalada: en una pestaña común Firefox mostraría un permiso.
  async function askPersistentOnce(): Promise<void> {
    if (persistentRequested || !deps.isStandalone()) {
      return;
    }

    persistentRequested = true;
    await deps.requestPersistent();
  }

  async function download(): Promise<void> {
    timer = null;

    if (disposed || !deps.isControlled()) {
      return;
    }

    lastStartedAt = Date.now();

    try {
      const result = await deps.fetchSnapshot();

      if (!result.ok) {
        logger.info("No se pudo descargar la copia de la biblioteca", { code: result.error.code });
        return;
      }

      await deps.store.saveSnapshot(result.data);
      onSaved(result.data.savedAt);
      await askPersistentOnce();
    } catch (error) {
      // Queda la copia anterior: con conexión, la pantalla ya muestra los datos del servidor.
      logger.info("No se pudo descargar la copia de la biblioteca", { error });
    }
  }

  const schedule = () => {
    timer ??= setTimeout(() => void download(), SNAPSHOT_COALESCE_MS);
  };

  return {
    schedule,
    scheduleIfStale() {
      if (lastStartedAt === null || Date.now() - lastStartedAt >= SNAPSHOT_REFRESH_MIN_MS) {
        schedule();
      }
    },
    dispose() {
      disposed = true;

      if (timer !== null) {
        clearTimeout(timer);
      }
    },
  };
}

/**
 * Mantiene al día la copia de la biblioteca del dispositivo (`08` design.md §6) y devuelve su fecha, la que dice
 * el aviso de sin conexión. Sin un service worker que controle la página no descarga ni lee nada.
 */
export function useOfflineSnapshot(overrides: Partial<OfflineSnapshotDeps> = {}): Readonly<{ savedAt: string | null }> {
  const [deps] = useState<OfflineSnapshotDeps>(() => ({ ...defaultDeps(), ...overrides }));
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const runner = useRef<SnapshotRunner | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const current = createSnapshotRunner(deps, setSavedAt);
    runner.current = current;

    const readSaved = () => {
      if (!deps.isControlled()) {
        return;
      }

      deps.store
        .readSnapshot()
        .then((saved) => setSavedAt((previous) => previous ?? saved?.savedAt ?? null))
        .catch((error: unknown) => logger.info("No se pudo leer la copia de la biblioteca", { error }));
    };

    // La primera visita: el service worker toma la página recién después de instalarse.
    const onControllerChange = () => {
      readSaved();
      current.schedule();
    };

    readSaved();
    current.schedule();
    window.addEventListener("online", current.schedule);
    navigator.serviceWorker?.addEventListener("controllerchange", onControllerChange);
    // Con «controllerchange» ya escuchado: si la página quedó afuera, tomarla es lo que dispara la primera copia.
    deps
      .requestControl()
      .catch((error: unknown) => logger.info("La página quedó sin service worker", { error }));
    const stopListening = onActionSaved(current.schedule);

    return () => {
      current.dispose();
      window.removeEventListener("online", current.schedule);
      navigator.serviceWorker?.removeEventListener("controllerchange", onControllerChange);
      stopListening();
    };
  }, [deps]);

  useEffect(() => {
    runner.current?.scheduleIfStale();
  }, [pathname]);

  return { savedAt };
}
