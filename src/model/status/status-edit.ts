import { normalizeText } from "@/model/game/normalize-text";

import {
  DefaultStatusRemovalError,
  StatusInUseError,
  StatusNameRequiredError,
  StatusNameTakenError,
  StatusNameTooLongError,
} from "./errors";
import { DEFAULT_STATUSES, isActive, type Status, type StatusColor, type StatusGroupView } from "./status";
import type { StatusGroup } from "./status-group";

export const MAX_STATUS_NAME_LENGTH = 30;

/** El color de cada grupo: lo toma un estado nuevo (`07` design.md §6). */
const GROUP_COLORS: Readonly<Record<StatusGroup, StatusColor>> = {
  in_progress: "lime",
  not_started: "gray",
  finished: "blue",
  dropped: "coral",
};

export type StatusDirection = "up" | "down";

/** Un estado de fábrica conserva el color de siempre («Quiero jugarlo» en ámbar, «Lo probé» en violeta). */
export function statusColorFor(group: StatusGroup, systemKey: string | null): StatusColor {
  const original = DEFAULT_STATUSES.find((value) => value.systemKey !== null && value.systemKey === systemKey);
  return original?.color ?? GROUP_COLORS[group];
}

/** El nombre sin espacios en los bordes, entre 1 y 30 caracteres y sin repetir el de otro estado vigente. */
export function validateStatusName(statuses: readonly Status[], name: string, ownId?: string): string {
  const trimmed = name.trim();

  if (trimmed === "") {
    throw new StatusNameRequiredError();
  }

  if (trimmed.length > MAX_STATUS_NAME_LENGTH) {
    throw new StatusNameTooLongError({ max: MAX_STATUS_NAME_LENGTH });
  }

  const wanted = normalizeText(trimmed);

  if (statuses.some((status) => status.id !== ownId && normalizeText(status.name) === wanted)) {
    throw new StatusNameTakenError();
  }

  return trimmed;
}

export type NewStatus = Omit<Status, "id">;

/** Va al final de su grupo, sin `system_key`: eso lo marca como propio («TUYO»). */
export function planNewStatus(statuses: readonly Status[], group: StatusGroup, name: string): NewStatus {
  const valid = validateStatusName(statuses, name);
  const last = Math.max(0, ...statuses.filter((status) => status.group === group).map((status) => status.position));
  return { group, name: valid, color: statusColorFor(group, null), position: last + 1, systemKey: null };
}

export type StatusPosition = Readonly<{ id: string; position: number }>;

function sortedGroup(statuses: readonly Status[], group: StatusGroup): readonly Status[] {
  return statuses.filter((status) => status.group === group).toSorted((a, b) => a.position - b.position);
}

/**
 * Intercambia con el vecino del mismo grupo. Devuelve las posiciones de todo el grupo, numeradas de nuevo: así
 * dos estados con la misma posición (de un orden viejo) quedan separados. Vacío si no cambia nada.
 */
export function moveStatus(statuses: readonly Status[], id: string, direction: StatusDirection): readonly StatusPosition[] {
  const moving = statuses.find((status) => status.id === id);

  if (!moving) {
    return [];
  }

  const group = [...sortedGroup(statuses, moving.group)];
  const from = group.findIndex((status) => status.id === id);
  const to = direction === "up" ? from - 1 : from + 1;

  if (to < 0 || to >= group.length) {
    return [];
  }

  [group[from], group[to]] = [group[to], group[from]];
  return group.map((status, index) => ({ id: status.id, position: index + 1 }));
}

/** Un estado de fábrica no se borra, solo se desactiva; uno con juegos tampoco. */
export function planStatusRemoval(status: Pick<Status, "systemKey">, gamesWithIt: number): void {
  if (status.systemKey !== null) {
    throw new DefaultStatusRemovalError();
  }

  if (gamesWithIt > 0) {
    throw new StatusInUseError({ count: gamesWithIt });
  }
}

function keepGroups(groups: readonly StatusGroupView[], keep: (status: Status) => boolean): readonly StatusGroupView[] {
  return groups.map(({ group, statuses }) => ({ group, statuses: statuses.filter(keep) }));
}

/** Lo que ofrecen el diálogo de estado y el alta: los activos, más el actual del juego aunque esté desactivado. */
export function selectableStatuses(groups: readonly StatusGroupView[], currentId?: string): readonly StatusGroupView[] {
  return keepGroups(groups, (status) => isActive(status) || status.id === currentId);
}

/** Los filtros de la biblioteca: los activos y los desactivados que todavía tienen algún juego. */
export function filterableStatuses(
  groups: readonly StatusGroupView[],
  games: readonly Readonly<{ status: Pick<Status, "id"> }>[],
): readonly StatusGroupView[] {
  const inUse = new Set(games.map((game) => game.status.id));
  return keepGroups(groups, (status) => isActive(status) || inUse.has(status.id));
}
