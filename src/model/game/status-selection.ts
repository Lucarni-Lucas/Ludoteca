import { type LibraryFilters, toggleOption } from "@/model/game/filters";
import type { LibraryCounts } from "@/model/game/summary";
import type { Status, StatusGroupView } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

/**
 * Los estados elegidos (sueltos y grupos enteros) y qué grupo está abierto en la PC (`10b1` design.md §3). El grupo
 * abierto no filtra: con uno abierto y nada elegido, ese grupo está entero en `groups`.
 */
export type StatusSelection = Readonly<
  Pick<LibraryFilters, "statusIds" | "groups"> & {
    openGroup?: StatusGroup;
  }
>;

export type SelectedStatus = Readonly<{ kind: "status"; status: Status }> | Readonly<{ kind: "group"; group: StatusGroup }>;

type StatusRef = Pick<Status, "id" | "group">;

export const NO_STATUS_SELECTION: StatusSelection = { statusIds: [], groups: [] };

function isEmpty({ statusIds, groups }: StatusSelection): boolean {
  return statusIds.length === 0 && groups.length === 0;
}

function wholeGroup(group: StatusGroup): StatusSelection {
  return { statusIds: [], groups: [group], openGroup: group };
}

/** Sin nada elegido, el grupo abierto se ve entero. */
function withOpenGroup({ statusIds, groups }: StatusSelection, openGroup: StatusGroup): StatusSelection {
  const selection = { statusIds, groups, openGroup };
  return isEmpty(selection) ? wholeGroup(openGroup) : selection;
}

function idsOf(groups: readonly StatusGroupView[], group: StatusGroup): readonly string[] {
  return groups.find((view) => view.group === group)?.statuses.map(({ id }) => id) ?? [];
}

/** El de la URL o, en un link de antes, el de lo primero que esté elegido. Sin ninguno, «Todos». */
export function openGroupOf(selection: StatusSelection, groups: readonly StatusGroupView[]): StatusGroup | null {
  if (selection.openGroup) {
    return selection.openGroup;
  }

  const [firstGroup] = selection.groups;
  const [firstStatus] = selection.statusIds;
  return firstGroup ?? groups.find(({ statuses }) => statuses.some(({ id }) => id === firstStatus))?.group ?? null;
}

/** Abrir un grupo no cambia la lista si hay otra cosa elegida; si no, se ve ese grupo entero. */
export function openStatusGroup(
  selection: StatusSelection,
  group: StatusGroup,
  groups: readonly StatusGroupView[],
): StatusSelection {
  const current = openGroupOf(selection, groups);
  const onlyOpenGroup = selection.statusIds.length === 0 && selection.groups.every((selected) => selected === current);

  return onlyOpenGroup ? wholeGroup(group) : { ...selection, openGroup: group };
}

/** Un estado del grupo abierto. Si el grupo estaba entero, queda solo ese estado. */
export function toggleOpenStatus(selection: StatusSelection, status: StatusRef): StatusSelection {
  const { id, group } = status;

  if (selection.groups.includes(group)) {
    return { statusIds: [...selection.statusIds, id], groups: toggleOption(selection.groups, group), openGroup: group };
  }

  return withOpenGroup({ ...selection, statusIds: toggleOption(selection.statusIds, id) }, group);
}

/** El grupo entero, sin sus estados sueltos. */
export function toggleWholeGroup(
  selection: StatusSelection,
  group: StatusGroup,
  groups: readonly StatusGroupView[],
): StatusSelection {
  const own = idsOf(groups, group);
  const statusIds = selection.statusIds.filter((id) => !own.includes(id));
  return withOpenGroup({ statusIds, groups: toggleOption(selection.groups, group) }, group);
}

/** Lo elegido que no es del grupo abierto: va después de «También», con su «×». */
export function selectedElsewhere(
  selection: StatusSelection,
  groups: readonly StatusGroupView[],
): readonly SelectedStatus[] {
  const open = openGroupOf(selection, groups);

  return groups
    .filter(({ group }) => group !== open)
    .flatMap(({ group, statuses }): readonly SelectedStatus[] =>
      selection.groups.includes(group)
        ? [{ kind: "group", group }]
        : statuses.filter(({ id }) => selection.statusIds.includes(id)).map((status) => ({ kind: "status", status })),
    );
}

export function removeSelected(
  selection: StatusSelection,
  selected: SelectedStatus,
  groups: readonly StatusGroupView[],
): StatusSelection {
  const open = openGroupOf(selection, groups);
  const rest: StatusSelection =
    selected.kind === "group"
      ? { ...selection, groups: selection.groups.filter((group) => group !== selected.group) }
      : { ...selection, statusIds: selection.statusIds.filter((id) => id !== selected.status.id) };

  return open ? withOpenGroup(rest, open) : rest;
}

export function isStatusSelected({ statusIds, groups }: StatusSelection, status: StatusRef): boolean {
  return statusIds.includes(status.id) || groups.includes(status.group);
}

/** En la hoja del celu no hay grupos: uno entero se abre en sus estados, y tocar uno saca solo ese. */
export function toggleStatusInSheet(
  { statusIds, groups: selectedGroups }: StatusSelection,
  status: StatusRef,
  groups: readonly StatusGroupView[],
): StatusSelection {
  const expanded = selectedGroups.flatMap((group) => idsOf(groups, group));
  return { statusIds: toggleOption([...new Set([...statusIds, ...expanded])], status.id), groups: [] };
}

/** Los estados con juegos, y los elegidos aunque no tengan ninguno: si no, no habría cómo sacarlos. */
export function offeredStatuses(
  groups: readonly StatusGroupView[],
  counts: Pick<LibraryCounts, "statuses">,
  selection: StatusSelection,
): readonly StatusGroupView[] {
  return groups.map(({ group, statuses }) => ({
    group,
    statuses: statuses.filter(({ id }) => (counts.statuses[id] ?? 0) > 0 || selection.statusIds.includes(id)),
  }));
}
