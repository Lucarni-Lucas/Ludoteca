"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";

import { FilterIcon, SelectIcon } from "@/components/ui/icons";
import { countActiveFilters } from "@/model/game/filters";
import type { LibrarySort as SortOption } from "@/model/game/sort";
import type { StatusSelection } from "@/model/game/status-selection";
import type { StatusGroupView } from "@/model/status/status";

import type { FilterValues } from "./filter-sections";
import { FilterBar } from "./FilterBar";
import styles from "./LibraryBar.module.css";
import { LibrarySort } from "./LibrarySort";
import { StatusFilters } from "./StatusFilters";
import { TitleFilter } from "./TitleFilter";

const FILTER_ICON_SIZE = 18;
const SELECT_ICON_SIZE = 18;

type LibraryBarProps = FilterValues &
  Readonly<{
    groups: readonly StatusGroupView[];
    statusSelection: StatusSelection;
    onStatusChange: (selection: StatusSelection) => void;
    sort: SortOption;
    onSortChange: (sort: SortOption) => void;
    /** Sin ella, «Limpiar filtros» no aparece en la barra. */
    onClear?: () => void;
    /** La hoja de filtros del celu. */
    onOpenFilters: () => void;
    onStartSelection: () => void;
    /** Elegir juegos es para ocultarlos o mostrarlos: sin conexión no se puede. */
    selectionDisabled?: boolean;
    /** Mientras llegan los juegos, los controles se ven pero no se pueden tocar. */
    loading?: boolean;
    /** Mientras se eligen juegos: en la PC ocupa el lugar de los filtros y en el celu, toda la fila. */
    selectionBar?: ReactNode;
  }>;

/** «Filtros», con cuántos hay activos. Solo en el celu. */
function FiltersButton({ count, onClick }: Readonly<{ count: number; onClick: () => void }>) {
  const t = useTranslations("filters");

  return (
    <button type="button" className={styles.filtersButton} aria-haspopup="dialog" onClick={onClick}>
      <FilterIcon size={FILTER_ICON_SIZE} />
      {t("title")}
      {count > 0 ? (
        <>
          {" "}
          <span className={styles.count}>{count}</span>
        </>
      ) : null}
    </button>
  );
}

/** Los controles de Mis juegos, fijos debajo de la barra de arriba (`10b1` design.md §4). */
export function LibraryBar({
  groups,
  statusSelection,
  onStatusChange,
  sort,
  onSortChange,
  onClear,
  onOpenFilters,
  onStartSelection,
  selectionDisabled = false,
  loading = false,
  selectionBar,
  ...values
}: LibraryBarProps) {
  const t = useTranslations("library");
  const selecting = selectionBar !== undefined;
  const wasSelecting = useRef(selecting);
  const selectButton = useRef<HTMLButtonElement>(null);

  // Al terminar de elegir, el foco vuelve a donde estaba: el botón se fue mientras tanto.
  useEffect(() => {
    if (wasSelecting.current && !selecting) {
      selectButton.current?.focus();
    }

    wasSelecting.current = selecting;
  }, [selecting]);

  return (
    <div className={styles.bar} data-selecting={selecting ? "" : undefined} inert={loading}>
      <FiltersButton count={countActiveFilters(values.filters)} onClick={onOpenFilters} />
      <StatusFilters
        groups={groups}
        selection={statusSelection}
        counts={values.counts}
        hideCounts={loading}
        onChange={onStatusChange}
        aside={
          <div className={styles.aside}>
            <div className={styles.title}>
              <TitleFilter title={values.filters.title} onTitleChange={(title) => values.onChange({ title })} />
            </div>
            <LibrarySort sort={sort} onSortChange={onSortChange} />
          </div>
        }
      />
      {selectionBar ?? (
        <FilterBar {...values} onClear={onClear}>
          <button
            ref={selectButton}
            type="button"
            className={styles.select}
            disabled={selectionDisabled}
            onClick={onStartSelection}
          >
            <SelectIcon size={SELECT_ICON_SIZE} />
            <span className={styles.selectText}>{t("select")}</span>
          </button>
        </FilterBar>
      )}
    </div>
  );
}
