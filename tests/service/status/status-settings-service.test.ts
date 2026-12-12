import { describe, expect, it, vi } from "vitest";

import { DefaultStatusRemovalError, StatusInUseError, StatusNameTakenError, StatusNotFoundError } from "@/model/status/errors";
import type { NewStatus, StatusPosition } from "@/model/status/status-edit";
import { DEFAULT_STATUSES, type Status } from "@/model/status/status";
import { createStatusSettingsService } from "@/service/status/status-settings-service";

const USER_ID = "usuario";
const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const REPLAYING: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null };

function buildService(statuses: readonly Status[] = [...STATUSES, REPLAYING], gamesInStatus = 0) {
  const statusRepo = {
    listByUser: vi.fn(async () => statuses),
    rename: vi.fn(async (_userId: string, _statusId: string, _name: string) => undefined),
    savePositions: vi.fn(async (_userId: string, _positions: readonly StatusPosition[]) => undefined),
    setActive: vi.fn(async (_userId: string, _statusId: string, _active: boolean) => undefined),
    insert: vi.fn(async (_userId: string, value: NewStatus): Promise<Status> => ({ ...value, id: "nuevo" })),
    markRemoved: vi.fn(async (_userId: string, _statusId: string) => undefined),
    countGames: vi.fn(async (_userId: string, _statusId: string) => gamesInStatus),
  };
  return { service: createStatusSettingsService({ statusRepo }), statusRepo };
}

describe("rename", () => {
  it("guarda el nombre nuevo sin los espacios de los bordes", async () => {
    const { service, statusRepo } = buildService();

    const result = await service.rename(USER_ID, "wishlist", "  Lo próximo ");

    expect(result).toBe("renamed");
    expect(statusRepo.rename).toHaveBeenCalledWith(USER_ID, "wishlist", "Lo próximo");
  });

  it("con el mismo nombre no escribe y lo informa", async () => {
    const { service, statusRepo } = buildService();

    const result = await service.rename(USER_ID, "rejugando", "Rejugando ");

    expect(result).toBe("unchanged");
    expect(statusRepo.rename).not.toHaveBeenCalled();
  });

  it("un nombre repetido no llega al repositorio", async () => {
    const { service, statusRepo } = buildService();

    const rename = service.rename(USER_ID, "rejugando", "jugando");

    await expect(rename).rejects.toThrow(StatusNameTakenError);
    expect(statusRepo.rename).not.toHaveBeenCalled();
  });

  it("un id de otro usuario da StatusNotFoundError", async () => {
    const { service } = buildService();

    const rename = service.rename(USER_ID, "ajeno", "Otro");

    await expect(rename).rejects.toThrow(StatusNotFoundError);
  });
});

describe("move", () => {
  it("guarda las posiciones que decide el modelo", async () => {
    const { service, statusRepo } = buildService();

    const result = await service.move(USER_ID, "rejugando", "up");

    expect(result).toBe("moved");
    expect(statusRepo.savePositions).toHaveBeenCalledWith(USER_ID, [
      { id: "playing", position: 1 },
      { id: "rejugando", position: 2 },
      { id: "paused", position: 3 },
    ]);
  });

  it("en el borde no escribe y lo informa", async () => {
    const { service, statusRepo } = buildService();

    const result = await service.move(USER_ID, "playing", "up");

    expect(result).toBe("unchanged");
    expect(statusRepo.savePositions).not.toHaveBeenCalled();
  });

  it("un id de otro usuario da StatusNotFoundError", async () => {
    const { service } = buildService();

    const move = service.move(USER_ID, "ajeno", "down");

    await expect(move).rejects.toThrow(StatusNotFoundError);
  });
});

describe("setActive", () => {
  it("desactiva un estado propio del usuario", async () => {
    const { service, statusRepo } = buildService();

    await service.setActive(USER_ID, "tried", false);

    expect(statusRepo.setActive).toHaveBeenCalledWith(USER_ID, "tried", false);
  });

  it("un id de otro usuario da StatusNotFoundError", async () => {
    const { service, statusRepo } = buildService();

    const setActive = service.setActive(USER_ID, "ajeno", false);

    await expect(setActive).rejects.toThrow(StatusNotFoundError);
    expect(statusRepo.setActive).not.toHaveBeenCalled();
  });
});

describe("create", () => {
  it("arma el estado con el modelo: al final del grupo, con su color y sin system_key", async () => {
    const { service, statusRepo } = buildService(STATUSES);

    const created = await service.create(USER_ID, "in_progress", "Rejugando");

    expect(statusRepo.insert).toHaveBeenCalledWith(USER_ID, {
      group: "in_progress",
      name: "Rejugando",
      color: "lime",
      position: 3,
      systemKey: null,
    });
    expect(created.id).toBe("nuevo");
  });

  it("un nombre repetido no se crea", async () => {
    const { service, statusRepo } = buildService();

    const create = service.create(USER_ID, "dropped", "REJUGANDO");

    await expect(create).rejects.toThrow(StatusNameTakenError);
    expect(statusRepo.insert).not.toHaveBeenCalled();
  });
});

describe("remove", () => {
  it("Estado en uso", async () => {
    const { service, statusRepo } = buildService(undefined, 2);

    const remove = service.remove(USER_ID, "rejugando");

    await expect(remove).rejects.toThrow(StatusInUseError);
    expect(statusRepo.markRemoved).not.toHaveBeenCalled();
  });

  it("un estado de fábrica no se borra", async () => {
    const { service, statusRepo } = buildService();

    const remove = service.remove(USER_ID, "tried");

    await expect(remove).rejects.toThrow(DefaultStatusRemovalError);
    expect(statusRepo.markRemoved).not.toHaveBeenCalled();
  });

  it("uno propio sin juegos se borra", async () => {
    const { service, statusRepo } = buildService();

    await service.remove(USER_ID, "rejugando");

    expect(statusRepo.markRemoved).toHaveBeenCalledWith(USER_ID, "rejugando");
  });

  it("un id de otro usuario da StatusNotFoundError", async () => {
    const { service, statusRepo } = buildService();

    const remove = service.remove(USER_ID, "ajeno");

    await expect(remove).rejects.toThrow(StatusNotFoundError);
    expect(statusRepo.markRemoved).not.toHaveBeenCalled();
  });
});
