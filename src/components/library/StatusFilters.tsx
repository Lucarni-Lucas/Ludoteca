import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { GROUP_DOTS, statusDot } from "@/components/status/status-dots";
import { useStatusText } from "@/components/status/status-text";
import { passFocusOn } from "@/components/ui/arrow-focus";
import { Chip, chipClassName, Dot, RemovableChip } from "@/components/ui/Chip";
import { CheckIcon, ChevronDownIcon, CloseIcon } from "@/components/ui/icons";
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
  selectedElsewhere,
  type StatusSelection,
  toggleOpenStatus,
  toggleWholeGroup,
} from "@/model/game/status-selection";
import type { LibraryCounts } from "@/model/game/summary";
import type { Status, StatusGroupView } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

import { useFittingItems } from "@/hooks/use-fitting-items";
import { useOpenMenu } from "@/hooks/use-open-menu";

import styles from "./StatusFilters.module.css";

const ALL = "all";
const CHEVRON_SIZE = 14;
const ROW_ICON_SIZE = 16;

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
type RowMenu = "statuses" | "also";

type Removable = Readonly<{ id: string; label: string; dot: string; onRemove: () => void }>;

/** Lo elegido en los otros grupos: estados sueltos o grupos enteros. */
function useSelectedElsewhere({ groups, selection, onChange }: StatusRowProps): readonly Removable[] {
  const statusText = useStatusText();

  return selectedElsewhere(selection, groups).map((selected) => {
    const onRemove = () => onChange(removeSelected(selection, selected, groups));

    return selected.kind === "group"
      ? { id: selected.group, label: statusText.group(selected.group), dot: GROUP_DOTS[selected.group], onRemove }
      : { id: selected.status.id, label: statusText.name(selected.status), dot: statusDot(selected.status.color), onRemove };
  });
}

type MoreStatusesProps = Readonly<{
  group: string;
  statuses: readonly Status[];
  counts: LibraryCounts;
  isChosen: (status: Status) => boolean;
  onChoose: (status: Status) => void;
  onOpenChange: (open: boolean) => void;
}>;

/** Los que no entran en el renglón. Aplica y cierra: el elegido pasa al renglón, donde se ve. */
function MoreStatuses({ group, statuses, counts, isChosen, onChoose, onOpenChange }: MoreStatusesProps) {
  const t = useTranslations("filters");
  const statusText = useStatusText();
  const count = statuses.length;
  const chosen = statuses.filter(isChosen).length;

  return (
    <Menu
      label={t("moreStatusesOf", { group })}
      width="list"
      align="end"
      active={chosen > 0}
      buttonLabel={chosen > 0 ? t("moreStatusesChosen", { count, chosen }) : undefined}
      buttonClassName={`${chipClassName("sm")} ${styles.more}`}
      button={
        <>
          {t("moreStatuses")} <span className={styles.moreCount}>{count}</span>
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
                checked={isChosen(status)}
                trailing={isChosen(status) ? <CheckIcon size={ROW_ICON_SIZE} /> : null}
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

type MoreSelectedProps = Readonly<{
  selected: readonly Removable[];
  /** Al sacar el último, el botón se va: el foco pasa a otro lado. */
  onEmptied: () => void;
  onOpenChange: (open: boolean) => void;
}>;

/** «y 3 más»: los de «También» que no entran. Se sacan de a uno, sin cerrarlo. */
function MoreSelected({ selected, onEmptied, onOpenChange }: MoreSelectedProps) {
  const t = useTranslations("filters");

  function remove({ onRemove }: Removable, row: HTMLElement, close: () => void): void {
    if (selected.length === 1) {
      close();
      onEmptied();
    } else {
      passFocusOn(row);
    }

    onRemove();
  }

  return (
    <Menu
      label={t("moreSelectedLabel")}
      width="list"
      align="end"
      active
      buttonClassName={`${chipClassName("sm")} ${styles.more}`}
      button={
        <>
          {t("moreSelected", { count: selected.length })}
          <ChevronDownIcon size={CHEVRON_SIZE} />
        </>
      }
      onOpenChange={onOpenChange}
    >
      {(close) => (
        <div className={styles.moreList}>
          <MenuSearch items={selected} searchLabel={t("find.status")} emptyText={t("find.nothing")}>
            {(removable) => (
              <OptionRow
                key={removable.id}
                mark={<Dot color={removable.dot} />}
                label={removable.label}
                ariaLabel={t("remove", { name: removable.label })}
                trailing={<CloseIcon size={ROW_ICON_SIZE} />}
                onClick={({ currentTarget }) => remove(removable, currentTarget, close)}
              />
            )}
          </MenuSearch>
        </div>
      )}
    </Menu>
  );
}

function StatusRow(props: StatusRowProps) {
  const { groups, selection, counts, onChange, open } = props;
  const t = useTranslations("filters");
  const statusText = useStatusText();
  const group = statusText.group(open);
  const wholeSelected = selection.groups.includes(open);
  const statuses: readonly Status[] =
    offeredStatuses(groups, counts, selection).find((view) => view.group === open)?.statuses ?? [];
  const elsewhere = useSelectedElsewhere(props);
  const { openMenu, track } = useOpenMenu<RowMenu>();
  const { rowProps, sideProps, overflow, itemProps, moreProps } = useFittingItems<HTMLDivElement>({
    paused: openMenu !== null,
  });
  const hidden = statuses.filter(({ id }) => overflow.includes(id));
  const hiddenElsewhere = elsewhere.filter(({ id }) => overflow.includes(id));

  // Con el grupo entero se marca el primer botón, y no cada uno de sus estados.
  const isChosen = (status: Status) => !wholeSelected && isStatusSelected(selection, status);
  const choose = (status: Status) => onChange(toggleOpenStatus(selection, status));

  return (
    <div role="group" aria-label={t("statusesOf", { group })} className={styles.row} {...rowProps}>
      <div className={styles.side} {...sideProps}>
        <span className={styles.connector} aria-hidden="true" />
        <Chip
          size="sm"
          label={t("wholeGroup", { group })}
          count={counts.groups[open] ?? 0}
          pressed={wholeSelected}
          onClick={() => onChange(toggleWholeGroup(selection, open, groups))}
        />
        {statuses.map((status) => (
          <span key={status.id} className={styles.item} {...itemProps(status.id, isChosen(status))}>
            <Chip
              size="sm"
              label={statusText.name(status)}
              count={counts.statuses[status.id] ?? 0}
              dot={statusDot(status.color)}
              pressed={isChosen(status)}
              onClick={() => choose(status)}
            />
          </span>
        ))}
        <span className={styles.item} {...moreProps(hidden.length > 0)}>
          <MoreStatuses
            group={group}
            statuses={hidden}
            counts={counts}
            isChosen={isChosen}
            onChoose={choose}
            onOpenChange={track("statuses")}
          />
        </span>
      </div>
      {elsewhere.length > 0 ? (
        <div className={styles.side} {...sideProps}>
          <span className={styles.divider} aria-hidden="true" />
          <span className={styles.also}>{t("also")}</span>
          {elsewhere.map(({ id, label, dot, onRemove }) => (
            <span key={id} className={styles.item} {...itemProps(id)}>
              <RemovableChip label={label} dot={dot} removeLabel={t("remove", { name: label })} onRemove={onRemove} />
            </span>
          ))}
          <span className={styles.item} {...moreProps(hiddenElsewhere.length > 0)}>
            <MoreSelected
              selected={hiddenElsewhere}
              onEmptied={() => rowProps.ref.current?.querySelector("button")?.focus()}
              onOpenChange={track("also")}
            />
          </span>
        </div>
      ) : null}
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
