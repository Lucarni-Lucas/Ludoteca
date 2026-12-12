import type { LibraryGame } from "@/model/game/library-game";
import { StatusNotFoundError } from "@/model/status/errors";
import {
  type GameMove,
  moveStatus,
  type NewStatus,
  planNewStatus,
  planStatusRemoval,
  restoredName,
  type StatusDirection,
  type StatusPosition,
  validateStatusName,
} from "@/model/status/status-edit";
import type { Status } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

type StatusSettingsDependencies = Readonly<{
  statusRepo: Readonly<{
    listByUser(userId: string): Promise<readonly Status[]>;
    insert(userId: string, value: NewStatus): Promise<Status>;
    rename(userId: string, statusId: string, name: string): Promise<void>;
    savePositions(userId: string, positions: readonly StatusPosition[]): Promise<void>;
    setActive(userId: string, statusId: string, active: boolean): Promise<void>;
    markRemoved(userId: string, statusId: string, moves: readonly GameMove[]): Promise<void>;
    countGamesByStatus(userId: string): Promise<ReadonlyMap<string, number>>;
  }>;
  gameRepo: Readonly<{ listLibrary(userId: string): Promise<readonly LibraryGame[]> }>;
  clock: Readonly<{ today(): string }>;
}>;

/** Si guardó algo o si ya estaba así: la pantalla lo dice en los dos casos. */
export type SettingsChange = "renamed" | "moved" | "unchanged";

export type StatusSettingsService = Readonly<{
  rename(userId: string, statusId: string, name: string): Promise<SettingsChange>;
  /** «Restaurar nombre»: vuelve al de fábrica, que se ve en el idioma elegido (`07` design.md §6). */
  restoreName(userId: string, statusId: string): Promise<SettingsChange>;
  move(userId: string, statusId: string, direction: StatusDirection): Promise<SettingsChange>;
  setActive(userId: string, statusId: string, active: boolean): Promise<void>;
  create(userId: string, group: StatusGroup, name: string): Promise<Status>;
  /** Con juegos, `targetId` es el estado al que pasan antes de borrarlo (`07` design.md §6). */
  remove(userId: string, statusId: string, targetId: string | null): Promise<void>;
  /** Cuántos juegos tiene cada estado, para preguntar a qué estado pasan al borrarlo. */
  countGames(userId: string): Promise<ReadonlyMap<string, number>>;
}>;

/** Aparte de `status-service.ts`, para no cambiar las dependencias que ya usan sus tests (`07` design.md §6). */
export function createStatusSettingsService({ statusRepo, gameRepo, clock }: StatusSettingsDependencies): StatusSettingsService {
  /** Uno ajeno, borrado o inexistente no se encuentra. */
  function findOwn(statuses: readonly Status[], statusId: string): Status {
    const found = statuses.find((status) => status.id === statusId);

    if (!found) {
      throw new StatusNotFoundError();
    }

    return found;
  }

  /** Los estados vigentes del usuario y el pedido. */
  async function ownStatus(userId: string, statusId: string) {
    const statuses = await statusRepo.listByUser(userId);
    return { statuses, status: findOwn(statuses, statusId) };
  }

  /** Igual que antes no escribe nada, y la pantalla lo dice. */
  async function saveName(userId: string, status: Status, name: string): Promise<SettingsChange> {
    if (name === status.name) {
      return "unchanged";
    }

    await statusRepo.rename(userId, status.id, name);
    return "renamed";
  }

  return {
    async rename(userId, statusId, name) {
      const { statuses, status } = await ownStatus(userId, statusId);
      return saveName(userId, status, validateStatusName(statuses, name, statusId));
    },

    async restoreName(userId, statusId) {
      const { statuses, status } = await ownStatus(userId, statusId);
      return saveName(userId, status, restoredName(statuses, status));
    },

    async move(userId, statusId, direction) {
      const { statuses } = await ownStatus(userId, statusId);
      const positions = moveStatus(statuses, statusId, direction);

      if (positions.length === 0) {
        return "unchanged";
      }

      await statusRepo.savePositions(userId, positions);
      return "moved";
    },

    async setActive(userId, statusId, active) {
      await ownStatus(userId, statusId);
      await statusRepo.setActive(userId, statusId, active);
    },

    async create(userId, group, name) {
      const statuses = await statusRepo.listByUser(userId);
      return statusRepo.insert(userId, planNewStatus(statuses, group, name));
    },

    async remove(userId, statusId, targetId) {
      const { statuses, status } = await ownStatus(userId, statusId);
      const target = targetId === null ? null : findOwn(statuses, targetId);
      const games = (await gameRepo.listLibrary(userId)).filter((game) => game.status.id === statusId);

      await statusRepo.markRemoved(userId, statusId, planStatusRemoval(status, games, target, clock.today()));
    },

    countGames(userId) {
      return statusRepo.countGamesByStatus(userId);
    },
  };
}
