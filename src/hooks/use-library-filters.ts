"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { clearedFilters, type LibraryFilters } from "@/model/game/filters";
import { type LibraryView, parseLibraryView, serializeLibraryView } from "@/model/game/filter-params";
import type { LibrarySort } from "@/model/game/sort";
import type { StatusSelection } from "@/model/game/status-selection";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function getSnapshot(): string {
  return window.location.search;
}

function writeView(view: LibraryView): void {
  const query = serializeLibraryView(view);

  // replaceState y no el router: filtrar es instantáneo y no tiene que ir al servidor.
  window.history.replaceState(window.history.state, "", query ? `?${query}` : window.location.pathname);
  listeners.forEach((listener) => listener());
}

/** `initialSearch` es la query con la que el servidor pintó la página: evita que la hidratación difiera. */
export function useLibraryFilters(initialSearch: string) {
  const search = useSyncExternalStore(subscribe, getSnapshot, () => initialSearch);
  const view = useMemo(() => parseLibraryView(search), [search]);

  const setFilters = useCallback(
    (changes: Partial<LibraryFilters>) => {
      // La hoja del celu elige estados sin abrir ningún grupo: el que hubiera quedado abierto ya no vale.
      const openGroup = changes.statusIds || changes.groups ? undefined : view.openGroup;
      writeView({ ...view, filters: { ...view.filters, ...changes }, openGroup });
    },
    [view],
  );

  /** Los estados y el grupo abierto cambian juntos: son un solo paso en la URL (`10b1` design.md §3). */
  const setStatusSelection = useCallback(
    ({ statusIds, groups, openGroup }: StatusSelection) => {
      writeView({ ...view, filters: { ...view.filters, statusIds, groups }, openGroup });
    },
    [view],
  );

  const setSort = useCallback(
    (sort: LibrarySort) => {
      writeView({ ...view, sort });
    },
    [view],
  );

  // Limpiar no toca el orden, que no es un filtro, y cierra el grupo de estados abierto.
  const clearFilters = useCallback(() => {
    writeView({ filters: clearedFilters(view.filters), sort: view.sort });
  }, [view]);

  const statusSelection = useMemo<StatusSelection>(
    () => ({ statusIds: view.filters.statusIds, groups: view.filters.groups, openGroup: view.openGroup }),
    [view],
  );

  return { filters: view.filters, sort: view.sort, statusSelection, setFilters, setStatusSelection, setSort, clearFilters };
}
