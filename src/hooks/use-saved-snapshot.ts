"use client";

import { useEffect, useState } from "react";

import { createOfflineStore, type OfflineStore } from "@/device/offline-store";
import type { GameDetail, OfflineSnapshot } from "@/model/device/snapshot";
import { logger } from "@/shared/logger";

/** Lo leído del dispositivo: `loading` hasta que IndexedDB responde, después lo que haya (o `null`). */
export type Saved<T> = Readonly<{ status: "loading" }> | Readonly<{ status: "ready"; value: T | null }>;

const LOADING = { status: "loading" } as const;
const SNAPSHOT_KEY = "snapshot";

type Reader<T> = (store: OfflineStore, key: string) => Promise<T | null>;

const readSnapshot: Reader<OfflineSnapshot> = (store) => store.readSnapshot();
const readGameDetail: Reader<GameDetail> = (store, gameId) => store.readGameDetail(gameId);

function useSaved<T>(overrideStore: OfflineStore | undefined, key: string, read: Reader<T>): Saved<T> {
  const [store] = useState(() => overrideStore ?? createOfflineStore());
  const [saved, setSaved] = useState<Readonly<{ key: string; result: Saved<T> }>>({ key, result: LOADING });

  useEffect(() => {
    let active = true;

    read(store, key)
      .catch((error: unknown) => {
        // Sin poder leer, es lo mismo que no tener nada guardado: la pantalla lo dice.
        logger.info("No se pudo leer lo guardado en el dispositivo", { error });
        return null;
      })
      .then((value) => {
        if (active) {
          setSaved({ key, result: { status: "ready", value } });
        }
      });

    return () => {
      active = false;
    };
  }, [store, key, read]);

  return saved.key === key ? saved.result : LOADING;
}

/** La copia de la biblioteca del dispositivo, para la página sin conexión (`08` design.md §5). */
export function useSavedSnapshot(store?: OfflineStore): Saved<OfflineSnapshot> {
  return useSaved(store, SNAPSHOT_KEY, readSnapshot);
}

/** El diario y la reseña guardados de una ficha (`08` design.md §7). */
export function useSavedGameDetail(gameId: string, store?: OfflineStore): Saved<GameDetail> {
  return useSaved(store, gameId, readGameDetail);
}
