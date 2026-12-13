"use client";

import { useEffect, useState } from "react";

import { isServiceWorkerControlled } from "@/device/display-mode";
import { createOfflineStore, type OfflineStore } from "@/device/offline-store";
import type { JournalEntry } from "@/model/journal/journal-entry";
import { logger } from "@/shared/logger";

export type RememberGameDetailDeps = Readonly<{
  store: OfflineStore;
  isOnline: () => boolean;
  isControlled: () => boolean;
}>;

function defaultDeps(): RememberGameDetailDeps {
  return { store: createOfflineStore(), isOnline: () => navigator.onLine, isControlled: isServiceWorkerControlled };
}

type GameDetailInput = Readonly<{ gameId: string; journal: readonly JournalEntry[]; review: string | null }>;

/**
 * Guarda en el dispositivo el diario y la reseña de la ficha cada vez que llegan del servidor, también después de
 * guardar (`08` design.md §7). Sin conexión no escribe: lo que hay en pantalla puede ser más viejo que lo guardado.
 */
export function useRememberGameDetail(
  { gameId, journal, review }: GameDetailInput,
  overrides: Partial<RememberGameDetailDeps> = {},
): void {
  const [deps] = useState<RememberGameDetailDeps>(() => ({ ...defaultDeps(), ...overrides }));

  useEffect(() => {
    if (!deps.isControlled() || !deps.isOnline()) {
      return;
    }

    deps.store
      .saveGameDetail({ gameId, journal, review, savedAt: new Date().toISOString() })
      .catch((error: unknown) => logger.info("No se pudo guardar la ficha en el dispositivo", { error, gameId }));
  }, [deps, gameId, journal, review]);
}
