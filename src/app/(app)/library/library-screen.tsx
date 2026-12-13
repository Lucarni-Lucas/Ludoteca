"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useMemo, useState } from "react";

import { AddGameShortcut } from "@/components/layout/AddGameShortcut";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilterPanel } from "@/components/library/FilterPanel";
import { GroupTabs } from "@/components/library/GroupTabs";
import { LibraryEmpty } from "@/components/library/LibraryEmpty";
import { LibraryGrid } from "@/components/library/LibraryGrid";
import { LibrarySort } from "@/components/library/LibrarySort";
import { LibraryToolbar } from "@/components/library/LibraryToolbar";
import { MobileFilters } from "@/components/library/MobileFilters";
import { NoResults } from "@/components/library/NoResults";
import { SelectionBar } from "@/components/library/SelectionBar";
import { StatusFilters } from "@/components/library/StatusFilters";
import { useStatusNames } from "@/components/status/status-names";
import { FilterIcon } from "@/components/ui/icons";
import { useLibraryFilters } from "@/hooks/use-library-filters";
import { useSelection } from "@/hooks/use-selection";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { filterLibrary, visibleGames } from "@/model/game/filters";
import type { LibraryGame } from "@/model/game/library-game";
import { sortLibrary } from "@/model/game/sort";
import { countLibraryOptions, listStoreOptions, listTagOptions, summarizeLibrary } from "@/model/game/summary";
import type { StatusGroupView } from "@/model/status/status";
import { filterableStatuses } from "@/model/status/status-edit";

import { setHiddenAction } from "./actions";
import styles from "./page.module.css";

const FILTER_ICON_SIZE = 20;

type LibraryScreenProps = Readonly<{
  games: readonly LibraryGame[];
  statusGroups: readonly StatusGroupView[];
  /** «Mostrar etiqueta del puntaje», de los ajustes de la cuenta (`07` design.md §11). */
  showScoreLabel?: boolean;
  avatarInitial: string;
  initialSearch: string;
  /** El aviso de juegos repetidos (`06` design.md §10), arriba de la grilla. */
  notice?: ReactNode;
}>;

function Header({
  avatarInitial,
  onOpenFilters,
}: Readonly<{ avatarInitial: string; onOpenFilters?: () => void }>) {
  const t = useTranslations();

  return (
    <PageHeader
      title={t("library.title")}
      wideTitle={t("library.wideTitle")}
      avatarInitial={avatarInitial}
      actions={
        <>
          {onOpenFilters ? (
            <button type="button" className={styles.filtersButton} aria-label={t("filters.title")} onClick={onOpenFilters}>
              <FilterIcon size={FILTER_ICON_SIZE} />
            </button>
          ) : null}
          <AddGameShortcut />
        </>
      }
    />
  );
}

export function LibraryScreen({
  games,
  statusGroups,
  avatarInitial,
  initialSearch,
  notice,
  showScoreLabel = false,
}: LibraryScreenProps) {
  const t = useTranslations("library");
  // «en «Quiero jugarlo»», con el nombre que tenga hoy (`07` design.md §17).
  const names = useStatusNames();
  const { filters, sort, setFilters, setSort, clearFilters } = useLibraryFilters(initialSearch);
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
        <Header avatarInitial={avatarInitial} />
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
      <div className={styles.top}>
        <div className={styles.heading}>
          <Header avatarInitial={avatarInitial} onOpenFilters={() => setFiltersOpen(true)} />
          <p className={styles.summary}>{t("summary", { ...summary, wishlistStatus: names.wishlist })}</p>
        </div>
        <div className={styles.sort}>
          <LibrarySort sort={sort} onSortChange={setSort} />
        </div>
        <div className={styles.toolbar}>
          <LibraryToolbar
            title={filters.title}
            onTitleChange={(title) => setFilters({ title })}
            onStartSelection={selection.start}
            selectionDisabled={!canSave}
          />
        </div>
      </div>

      {selection.active ? (
        <SelectionBar
          count={selection.selectedIds.size}
          markLabel={unmark ? t("selection.unmark") : t("selection.mark")}
          pending={hidden.pending}
          errorMessage={hidden.errorMessage}
          onMark={() => void applyMark()}
          onCancel={selection.stop}
          disabled={!canSave}
        />
      ) : null}

      {notice}

      <div className={styles.columns}>
        <aside className={styles.filters}>
          <FilterPanel {...panel} />
        </aside>

        <div className={styles.results}>
          <div className={styles.wideOnly}>
            <StatusFilters groups={filterGroups} filters={filters} counts={counts} onChange={setFilters} />
          </div>
          <div className={styles.narrowOnly}>
            <GroupTabs groups={filterGroups} filters={filters} counts={counts} onChange={setFilters} />
          </div>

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
