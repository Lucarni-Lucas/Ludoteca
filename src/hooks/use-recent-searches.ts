"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { addRecentSearch } from "@/model/game/recent-searches";
import { logger } from "@/shared/logger";

export const RECENT_SEARCHES_KEY = "ludoteca.check.recent";
/** Una búsqueda se guarda al pasar este tiempo sin escribir: así no se guardan los pedazos. */
export const RECENT_SEARCH_DELAY_MS = 1000;

const NO_RECENT: readonly string[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readRaw(): string | null {
  return window.localStorage.getItem(RECENT_SEARCHES_KEY);
}

// En el servidor no hay búsquedas recientes: se leen en el navegador, después de hidratar.
function readServerRaw(): string | null {
  return null;
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** Lo guardado es del dispositivo: si alguien lo tocó y no es una lista de textos, se descarta. */
function parseRecent(raw: string | null): readonly string[] {
  if (raw === null) {
    return NO_RECENT;
  }

  try {
    const value: unknown = JSON.parse(raw);

    if (isTextList(value)) {
      return value;
    }
  } catch (error) {
    logger.warn("Las búsquedas recientes guardadas no se pueden leer", { error });
    return NO_RECENT;
  }

  logger.warn("Las búsquedas recientes guardadas no son una lista de textos");
  return NO_RECENT;
}

function writeRecent(list: readonly string[]): void {
  window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  listeners.forEach((listener) => listener());
}

/** Al cerrar sesión: lo que buscó una cuenta no queda a la vista de la siguiente (`08` design.md §11). */
export function clearRecentSearches(): void {
  window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  listeners.forEach((listener) => listener());
}

/** Guarda `query` al pasar 1 s sin escribir; `remember` la guarda enseguida (Enter o una búsqueda reciente). */
export function useRecentSearches(query: string) {
  const raw = useSyncExternalStore(subscribe, readRaw, readServerRaw);
  const recent = useMemo(() => parseRecent(raw), [raw]);

  const remember = useCallback((text: string) => {
    const current = parseRecent(readRaw());
    const next = addRecentSearch(current, text);

    if (next !== current) {
      writeRecent(next);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => remember(query), RECENT_SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query, remember]);

  return { recent, remember };
}
