import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { GROUP_DOTS, statusDot } from "@/components/status/status-dots";
import { useStatusText } from "@/components/status/status-text";
import { Chip, chipClassName, Dot, RemovableChip } from "@/components/ui/Chip";
import { ChevronDownIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/Menu";
import { MenuSearch } from "@/components/ui/MenuSearch";
import { OptionRow } from "@/components/ui/OptionRow";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  isStatusSelected,
  NO_STATUS_SELECTION,
  offeredStatuses,
  openGroupOf,
  openStatusGroup,
  removeSelected,
  type SelectedStatus,
  selectedElsewhere,
  type StatusSelection,
  toggleOpenStatus,
  toggleWholeGroup,
} from "@/model/game/status-selection";
import type { LibraryCounts } from "@/model/game/summary";
import type { Status, StatusGroupView } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

import { useFittingItems } from "@/hooks/use-fitting-items";

import styles from "./StatusFilters.module.css";

const ALL = "all";
const CHEVRON_SIZE = 14;

type StatusFiltersProps = Readonly<{
  groups: readonly StatusGroupView[];
  selection: StatusSelection;
  counts: LibraryCounts;
  /** Mientras llegan los juegos todavía no se sabe cuántos son. */
  hideCounts?: boolean;
  onChange: (selection: StatusSelection) => void;
  /** Lo que va a la derecha de los grupos: el título y el orden. */
  aside?: ReactNode;
}>;

type StatusRowProps = Omit<StatusFiltersProps, "aside" | "hideCounts"> & Readonly<{ open: StatusGroup }>;

function keyOf(selected: SelectedStatus): string {
  return selected.kind === "group" ? selected.group : selected.status.id;
}

/** Lo elegido en los otros grupos, cada uno con su «×». */
function Elsewhere({ groups, selection, onChange }: Pick<StatusRowProps, "groups" | "selection" | "onChange">) {
  const t = useTranslations("filters");
  const statusText = useStatusText();
  const elsewhere = selectedElsewhere(selection, groups);

  if (elsewhere.length === 0) {
    return null;
  }

  return (
    <>
      <span className={styles.divider} aria-hidden="true" />
      <span className={styles.also}>{t("also")}</span>
      {elsewhere.map((selected) => {
        const label = selected.kind === "group" ? statusText.group(selected.group) : statusText.name(selected.status);

        return (
          <RemovableChip
            key={keyOf(selected)}
            label={label}
            dot={selected.kind === "group" ? GROUP_DOTS[selected.group] : statusDot(selected.status.color)}
            removeLabel={t("remove", { name: label })}
            onRemove={() => onChange(removeSelected(selection, selected, groups))}
          />
        );
      })}
    </>
  );
}

type MoreStatusesProps = Readonly<{
  group: string;
  statuses: readonly Status[];
  counts: LibraryCounts;
  onChoose: (status: Status) => void;
  onOpenChange: (open: boolean) => void;
}>;

/** Los que no entran en el renglón. Aplica y cierra: el elegido pasa al renglón, donde se ve. */
function MoreStatuses({ group, statuses, counts, onChoose, onOpenChange }: MoreStatusesProps) {
  const t = useTranslations("filters");
  const statusText = useStatusText();

  return (
    <Menu
      label={t("moreStatusesOf", { group })}
      width="list"
      align="end"
      buttonClassName={`${chipClassName("sm")} ${styles.more}`}
      button={
        <>
          {t("moreStatuses")} <span className={styles.moreCount}>{statuses.length}</span>
          <ChevronDownIcon size={CHEVRON_SIZE} />
        </>
      }
      onOpenChange={onOpenChange}
    >
      {(close) => (
        <div className={styles.moreList}>
          <MenuSearch
            items={statuses.map((status) => ({ id: status.id, label: statusText.name(status), status }))}
            searchLabel={t("find.status")}
            emptyText={t("find.nothing")}
          >
            {({ id, label, status }) => (
              <OptionRow
                key={id}
                mark={<Dot color={statusDot(status.color)} />}
                label={label}
                count={counts.statuses[id] ?? 0}
                onClick={() => {
                  onChoose(status);
                  close();
                }}
              />
            )}
          </MenuSearch>
        </div>
      )}
    </Menu>
  );
}

function StatusRow({ groups, selection, counts, onChange, open }: StatusRowProps) {
  const t = useTranslations("filters");
  const statusText = useStatusText();
  const group = statusText.group(open);
  const wholeSelected = selection.groups.includes(open);
  const statuses: readonly Status[] =
    offeredStatuses(groups, counts, selection).find((view) => view.group === open)?.statuses ?? [];
  const [menuOpen, setMenuOpen] = useState(false);
  const { rowProps, overflow, itemProps, moreProps } = useFittingItems<HTMLDivElement>({ paused: menuOpen });

  function choose(status: Status): void {
    onChange(toggleOpenStatus(selection, status));
  }

  return (
    <div role="group" aria-label={t("statusesOf", { group })} className={styles.row} {...rowProps}>
      <span className={styles.connector} aria-hidden="true" />
      <Chip
        size="sm"
        label={t("wholeGroup", { group })}
        count={counts.groups[open] ?? 0}
        pressed={wholeSelected}
        onClick={() => onChange(toggleWholeGroup(selection, open, groups))}
      />
      {statuses.map((status) => {
        // Con el grupo entero se marca el primer botón, y no cada uno de sus estados.
        const pressed = !wholeSelected && isStatusSelected(selection, status);

        return (
          <span key={status.id} className={styles.item} {...itemProps(status.id, pressed)}>
            <Chip
              size="sm"
              label={statusText.name(status)}
              count={counts.statuses[status.id] ?? 0}
              dot={statusDot(status.color)}
              pressed={pressed}
              onClick={() => choose(status)}
            />
          </span>
        );
      })}
      <span className={styles.item} {...moreProps}>
        <MoreStatuses
          group={group}
          statuses={statuses.filter(({ id }) => overflow.includes(id))}
          counts={counts}
          onChoose={choose}
          onOpenChange={setMenuOpen}
        />
      </span>
      <Elsewhere groups={groups} selection={selection} onChange={onChange} />
    </div>
  );
}

/** Los estados en la PC: los grupos y, con uno abierto, el renglón de sus estados (`10b1` design.md §3). */
export function StatusFilters({ aside, hideCounts = false, ...props }: StatusFiltersProps) {
  const { groups, selection, counts, onChange } = props;
  const t = useTranslations("filters");
  const statusText = useStatusText();
  const open = openGroupOf(selection, groups);
  const shown = (count: number) => (hideCounts ? undefined : count);
  const options = [
    { value: ALL, label: t("all"), count: shown(counts.total) },
    ...groups.map(({ group }) => ({
      value: group,
      label: statusText.group(group),
      count: shown(counts.groups[group] ?? 0),
      dot: GROUP_DOTS[group],
    })),
  ] as const;

  function choose(value: StatusGroup | typeof ALL): void {
    onChange(value === ALL ? NO_STATUS_SELECTION : openStatusGroup(selection, value, groups));
  }

  return (
    <>
      <div className={styles.groups}>
        <div className={styles.control}>
          <SegmentedControl label={t("statusGroups")} options={options} value={open ?? ALL} onChange={choose} />
        </div>
        {aside}
      </div>
      {open ? <StatusRow {...props} open={open} /> : null}
    </>
  );
}
