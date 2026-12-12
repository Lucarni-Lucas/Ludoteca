import { type GameStatusChange, planGameStatusChange } from "@/model/game/game-status";
import type { LibraryGame } from "@/model/game/library-game";
import { normalizeText } from "@/model/game/normalize-text";

import {
  DefaultStatusRemovalError,
  OwnStatusRestoreError,
  StatusInUseError,
  StatusNameRequiredError,
  StatusNameTakenError,
  StatusNameTooLongError,
  StatusRemovalTargetError,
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

/** El nombre de fábrica de un estado de fábrica, para «Restaurar nombre»; como al renombrar, sin repetir otro. */
export function restoredName(statuses: readonly Status[], status: Pick<Status, "id" | "systemKey">): string {
  const original = DEFAULT_STATUSES.find((value) => value.systemKey !== null && value.systemKey === status.systemKey);

  if (!original) {
    throw new OwnStatusRestoreError();
  }

  return validateStatusName(statuses, original.name, status.id);
}

type MovedGame = Parameters<typeof planGameStatusChange>[0] & Pick<LibraryGame, "id">;

/** El pase de un juego del estado que se borra: su cambio en el diario y sus marcas. */
export type GameMove = GameStatusChange & Readonly<{ gameId: string }>;

/**
 * Son varios juegos a la vez y no hay un aviso por juego: «Jugado» y «Completado» cambian «Sin fin» como si se
 * aceptara (`07` design.md §6).
 */
const MOVE_CHOICE = { acceptEndless: true } as const;

/**
 * Un estado de fábrica no se borra, solo se desactiva. Los juegos de uno propio pasan antes a otro estado activo,
 * cada uno con su cambio en el diario y, si van a «Abandonado», con sus horas (`07` design.md §6).
 */
export function planStatusRemoval(
  status: Pick<Status, "id" | "systemKey">,
  games: readonly MovedGame[],
  target: Pick<Status, "id" | "systemKey" | "active"> | null,
  today: string,
): readonly GameMove[] {
  if (status.systemKey !== null) {
    throw new DefaultStatusRemovalError();
  }

  if (games.length === 0) {
    return [];
  }

  if (target === null) {
    throw new StatusInUseError({ count: games.length });
  }

  if (target.id === status.id || !isActive(target)) {
    throw new StatusRemovalTargetError();
  }

  return games.map((game) => ({ gameId: game.id, ...planGameStatusChange(game, target, today, MOVE_CHOICE) }));
}

function keepGroups(groups: readonly StatusGroupView[], keep: (status: Status) => boolean): readonly StatusGroupView[] {
  return groups.map(({ group, statuses }) => ({ group, statuses: statuses.filter(keep) }));
}

/** Lo que ofrecen el diálogo de estado y el alta: los activos, más el actual del juego aunque esté desactivado. */
export function selectableStatuses(groups: readonly StatusGroupView[], currentId?: string): readonly StatusGroupView[] {
  return keepGroups(groups, (status) => isActive(status) || status.id === currentId);
}

/** A dónde pueden pasar los juegos de un estado que se borra: los activos, sin él; un grupo sin ninguno no va. */
export function removalTargets(groups: readonly StatusGroupView[], statusId: string): readonly StatusGroupView[] {
  return keepGroups(groups, (status) => isActive(status) && status.id !== statusId).filter(({ statuses }) => statuses.length > 0);
}

/** Los filtros de la biblioteca: los activos y los desactivados que todavía tienen algún juego. */
export function filterableStatuses(
  groups: readonly StatusGroupView[],
  games: readonly Readonly<{ status: Pick<Status, "id"> }>[],
): readonly StatusGroupView[] {
  const inUse = new Set(games.map((game) => game.status.id));
  return keepGroups(groups, (status) => isActive(status) || inUse.has(status.id));
}
