"use client";

import { useTranslations } from "next-intl";

import { SleepingTuki } from "@/components/art/SleepingTuki";
import { NO_FILTERS } from "@/model/game/filters";
import { DEFAULT_SORT } from "@/model/game/sort";
import { NO_STATUS_SELECTION } from "@/model/game/status-selection";
import { countLibraryOptions } from "@/model/game/summary";
import { STATUS_GROUPS } from "@/model/status/status-group";

import { LibraryBar } from "./LibraryBar";
import grid from "./LibraryGrid.module.css";
import { LibraryLayout } from "./LibraryLayout";
import styles from "./LibraryLoading.module.css";

/** Dos filas de la grilla en la PC, y más que el alto de la pantalla en el celu. */
const PLACEHOLDER_COUNT = 12;
const PLACEHOLDERS = Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => index);
const TUKI_SIZE = 72;

const NO_COUNTS = countLibraryOptions([], NO_FILTERS.hidden);
const GROUPS = STATUS_GROUPS.map((group) => ({ group, statuses: [] }));

function ignore(): void {
  // La barra está inerte: no llega ninguna acción.
}

function Placeholder() {
  return (
    <div className={styles.card} data-placeholder="">
      <span className={styles.cover} />
      <span className={styles.lines}>
        <span className={styles.title} />
        <span className={styles.status} />
        <span className={styles.copies} />
      </span>
    </div>
  );
}

/**
 * Mis juegos mientras llegan los juegos: los controles y bloques con la forma de las tarjetas. Se dibuja en el
 * navegador: en el servidor, sus textos esperarían a la base, que es donde se guarda el idioma elegido.
 */
export function LibraryLoading() {
  const t = useTranslations("library.loading");

  return (
    <LibraryLayout
      summary={<span className={styles.summary} />}
      bar={
        <LibraryBar
          loading
          filters={NO_FILTERS}
          counts={NO_COUNTS}
          stores={[]}
          tags={[]}
          onChange={ignore}
          groups={GROUPS}
          statusSelection={NO_STATUS_SELECTION}
          onStatusChange={ignore}
          sort={DEFAULT_SORT}
          onSortChange={ignore}
          onOpenFilters={ignore}
          onStartSelection={ignore}
        />
      }
    >
      <div aria-busy="true">
        <p role="status" className={styles.tip}>
          <SleepingTuki size={TUKI_SIZE} />
          <span className={styles.spinner} aria-hidden="true" />
          {t("tip")}
        </p>
        <div className={grid.grid} aria-hidden="true">
          {PLACEHOLDERS.map((index) => (
            <Placeholder key={index} />
          ))}
        </div>
      </div>
    </LibraryLayout>
  );
}
