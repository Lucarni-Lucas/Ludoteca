"use client";

import { useTranslations } from "next-intl";

import { statusDot } from "@/components/status/status-dots";
import { useStatusText } from "@/components/status/status-text";
import { Chip } from "@/components/ui/Chip";
import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import { isStatusSelected, offeredStatuses, toggleStatusInSheet } from "@/model/game/status-selection";
import type { StatusGroupView } from "@/model/status/status";

import { FilterPanel, type FilterPanelProps } from "./FilterPanel";
import { FilterSection } from "./FilterSection";
import styles from "./MobileFilters.module.css";
import { TitleFilter } from "./TitleFilter";

type MobileFiltersProps = FilterPanelProps &
  Readonly<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    groups: readonly StatusGroupView[];
    resultCount: number;
    onClear: () => void;
  }>;

/** Los estados de todos los grupos, uno al lado del otro: acá se combinan sin abrir ninguno. */
function StatusOptions({
  groups,
  filters,
  counts,
  onChange,
}: Pick<MobileFiltersProps, "groups" | "filters" | "counts" | "onChange">) {
  const t = useTranslations("filters.questions");
  const statusText = useStatusText();
  const selection = { statusIds: filters.statusIds, groups: filters.groups };

  return (
    <FilterSection aspect="sheet" title={t("status")}>
      <div className={styles.chips}>
        {offeredStatuses(groups, counts, selection)
          .flatMap(({ statuses }) => statuses)
          .map((status) => (
            <Chip
              key={status.id}
              label={statusText.name(status)}
              dot={statusDot(status.color)}
              pressed={isStatusSelected(selection, status)}
              onClick={() => onChange(toggleStatusInSheet(selection, status, groups))}
            />
          ))}
      </div>
    </FilterSection>
  );
}

/** Es una ventana y no una ruta: necesita la biblioteca en memoria para decir «Ver 5 juegos». */
export function MobileFilters({ open, onOpenChange, groups, resultCount, onClear, ...panel }: MobileFiltersProps) {
  const t = useTranslations("filters");

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
      sheet="tall"
      footer={
        <>
          <button type="button" className={`${controls.secondary} ${styles.action}`} onClick={onClear}>
            {t("clear")}
          </button>
          <button
            type="button"
            className={`${controls.primary} ${styles.action} ${styles.see}`}
            onClick={() => onOpenChange(false)}
          >
            {t("seeGames", { count: resultCount })}
          </button>
        </>
      }
    >
      <div className={styles.sections}>
        <TitleFilter title={panel.filters.title} onTitleChange={(title) => panel.onChange({ title })} />
        <StatusOptions groups={groups} filters={panel.filters} counts={panel.counts} onChange={panel.onChange} />
        <FilterPanel {...panel} />
      </div>
    </Modal>
  );
}
