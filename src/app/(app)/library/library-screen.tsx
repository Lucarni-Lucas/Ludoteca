"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useMemo, useState } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { LibraryBar } from "@/components/library/LibraryBar";
import { LibraryEmpty } from "@/components/library/LibraryEmpty";
import { LibraryGrid } from "@/components/library/LibraryGrid";
import { MobileFilters } from "@/components/library/MobileFilters";
import { NoResults } from "@/components/library/NoResults";
import { SelectionBar } from "@/components/library/SelectionBar";
import { useStatusNames } from "@/components/status/status-names";
import { useLibraryFilters } from "@/hooks/use-library-filters";
import { useSelection } from "@/hooks/use-selection";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { filterLibrary, hasActiveFilters, visibleGames } from "@/model/game/filters";
import type { LibraryGame } from "@/model/game/library-game";
import { sortLibrary } from "@/model/game/sort";
import { countLibraryOptions, listStoreOptions, listTagOptions, summarizeLibrary } from "@/model/game/summary";
import type { StatusGroupView } from "@/model/status/status";
import { filterableStatuses } from "@/model/status/status-edit";

import { setHiddenAction } from "./actions";
import styles from "./page.module.css";

type LibraryScreenProps = Readonly<{
  games: readonly LibraryGame[];
  statusGroups: readonly StatusGroupView[];
  /** «Mostrar etiqueta del puntaje», de los ajustes de la cuenta (`07` design.md §11). */
  showScoreLabel?: boolean;
  initialSearch: string;
  /** El aviso de juegos repetidos (`06` design.md §10), arriba de la grilla. */
  notice?: ReactNode;
}>;

function Header({ summary }: Readonly<{ summary?: string }>) {
  const t = useTranslations("library");

  return (
    <div className={styles.heading}>
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} />
      {summary ? <p className={styles.summary}>{summary}</p> : null}
    </div>
  );
}

export function LibraryScreen({
  games,
  statusGroups,
  initialSearch,
  notice,
  showScoreLabel = false,
}: LibraryScreenProps) {
  const t = useTranslations("library");
  // «en «Quiero jugarlo»», con el nombre que tenga hoy (`07` design.md §17).
  const names = useStatusNames();
  const { filters, sort, statusSelection, setFilters, setStatusSelection, setSort, clearFilters } =
    useLibraryFilters(initialSearch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const selection = useSelection();
  const hidden = useServerAction(setHiddenAction);
  const { canSave } = useConnectivity();
  // Un estado desactivado sigue en los filtros mientras algún juego lo tenga (`07` design.md §6).
  const filterGroups = useMemo(() => filterableStatuses(statusGroups, games), [statusGroups, games]);

  const results = useMemo(() => sortLibrary(filterLibrary(games, filters), sort), [games, filters, sort]);
  const counts = useMemo(
    () => countLibraryOptions(games, filters.hidden),
    [games, filters.hidden],
  );
  // Las tiendas que ofrece el filtro son las de los juegos que se ven según «Ocultos» (`05` design.md §19).
  const stores = useMemo(() => listStoreOptions(visibleGames(games, filters.hidden)), [games, filters.hidden]);
  const summary = useMemo(() => summarizeLibrary(games), [games]);
  const tags = useMemo(() => listTagOptions(games, filters.hidden), [games, filters.hidden]);

  if (games.length === 0) {
    return (
      <div className={styles.page}>
        <Header />
        <LibraryEmpty />
      </div>
    );
  }

  const panel = { filters, counts, stores, tags, onChange: setFilters };
  const selectedGames = results.filter((game) => selection.selectedIds.has(game.id));
  // Si todo lo elegido ya está oculto, la acción útil es volver a mostrarlo.
  const unmark = selectedGames.length > 0 && selectedGames.every((game) => game.hidden);

  async function applyMark(): Promise<void> {
    const result = await hidden.run([...selection.selectedIds], !unmark);

    if (result.ok) {
      selection.stop();
    }
  }

  return (
    <div className={styles.page}>
      <Header summary={t("summary", { ...summary, wishlistStatus: names.wishlist })} />

      <LibraryBar
        {...panel}
        groups={filterGroups}
        statusSelection={statusSelection}
        onStatusChange={setStatusSelection}
        sort={sort}
        onSortChange={setSort}
        // Sin resultados ya hay un «Limpiar filtros», debajo del fantasma.
        onClear={hasActiveFilters(filters) && results.length > 0 ? clearFilters : undefined}
        onOpenFilters={() => setFiltersOpen(true)}
        onStartSelection={selection.start}
        selectionDisabled={!canSave}
        selectionBar={
          selection.active ? (
            <SelectionBar
              count={selection.selectedIds.size}
              markLabel={unmark ? t("selection.unmark") : t("selection.mark")}
              unmark={unmark}
              pending={hidden.pending}
              errorMessage={hidden.errorMessage}
              onMark={() => void applyMark()}
              onCancel={selection.stop}
              disabled={!canSave}
            />
          ) : undefined
        }
      />

      <div className={styles.results}>
        {notice}
        {results.length > 0 ? (
          <LibraryGrid
            games={results}
            showScoreLabel={showScoreLabel}
            selectedIds={selection.active ? selection.selectedIds : undefined}
            onToggleSelected={selection.active ? selection.toggle : undefined}
          />
        ) : (
          <NoResults onClear={clearFilters} />
        )}
      </div>

      <MobileFilters
        {...panel}
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        groups={filterGroups}
        resultCount={results.length}
        onClear={clearFilters}
      />
    </div>
  );
}
