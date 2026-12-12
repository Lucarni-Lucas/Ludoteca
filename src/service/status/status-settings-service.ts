import { StatusNotFoundError } from "@/model/status/errors";
import {
  moveStatus,
  type NewStatus,
  planNewStatus,
  planStatusRemoval,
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
    markRemoved(userId: string, statusId: string): Promise<void>;
    countGames(userId: string, statusId: string): Promise<number>;
  }>;
}>;

/** Si guardó algo o si ya estaba así: la pantalla lo dice en los dos casos. */
export type SettingsChange = "renamed" | "moved" | "unchanged";

export type StatusSettingsService = Readonly<{
  rename(userId: string, statusId: string, name: string): Promise<SettingsChange>;
  move(userId: string, statusId: string, direction: StatusDirection): Promise<SettingsChange>;
  setActive(userId: string, statusId: string, active: boolean): Promise<void>;
  create(userId: string, group: StatusGroup, name: string): Promise<Status>;
  remove(userId: string, statusId: string): Promise<void>;
}>;

/** Aparte de `status-service.ts`, para no cambiar las dependencias que ya usan sus tests (`07` design.md §6). */
export function createStatusSettingsService({ statusRepo }: StatusSettingsDependencies): StatusSettingsService {
  /** Los estados vigentes del usuario y el pedido; uno ajeno, borrado o inexistente no se encuentra. */
  async function ownStatus(userId: string, statusId: string) {
    const statuses = await statusRepo.listByUser(userId);
    const found = statuses.find((status) => status.id === statusId);

    if (!found) {
      throw new StatusNotFoundError();
    }

    return { statuses, status: found };
  }

  return {
    async rename(userId, statusId, name) {
      const { statuses, status } = await ownStatus(userId, statusId);
      const valid = validateStatusName(statuses, name, statusId);

      if (valid === status.name) {
        return "unchanged";
      }

      await statusRepo.rename(userId, statusId, valid);
      return "renamed";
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

    async remove(userId, statusId) {
      const { status } = await ownStatus(userId, statusId);
      planStatusRemoval(status, await statusRepo.countGames(userId, statusId));
      await statusRepo.markRemoved(userId, statusId);
    },
  };
}
