"use client";

import { useCallback, useMemo, useState } from "react";

import { searchLibrary } from "@/model/game/check-search";
import type { LibraryGame } from "@/model/game/library-game";

const QUERY_PARAM = "q";

/**
 * replaceState y no el router, como los filtros de la biblioteca: buscar es en memoria y no tiene que ir al
 * servidor en cada tecla. Recargar o volver muestra la misma búsqueda, sin sumar historia.
 */
function writeQuery(text: string): void {
  const url = new URL(window.location.href);

  if (text) {
    url.searchParams.set(QUERY_PARAM, text);
  } else {
    url.searchParams.delete(QUERY_PARAM);
  }

  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
}

/** `initialQuery` es el `?q=` con el que el servidor pintó la página (el buscador del encabezado lo manda). */
export function useCheckSearch(games: readonly LibraryGame[], initialQuery: string) {
  const [query, setQueryState] = useState(initialQuery);

  const setQuery = useCallback((text: string) => {
    setQueryState(text);
    writeQuery(text);
  }, []);

  const search = useMemo(() => searchLibrary(games, query), [games, query]);

  return { query, setQuery, search };
}
