import { describe, expect, it, vi } from "vitest";

import type { LibraryGame } from "@/model/game/library-game";
import {
  DefaultStatusRemovalError,
  OwnStatusRestoreError,
  StatusInUseError,
  StatusNameTakenError,
  StatusNotFoundError,
} from "@/model/status/errors";
import type { GameMove, NewStatus, StatusPosition } from "@/model/status/status-edit";
import { DEFAULT_STATUSES, type Status } from "@/model/status/status";
import { createStatusSettingsService } from "@/service/status/status-settings-service";

import { buildGame } from "../../model/game/library-fixtures";

const USER_ID = "usuario";
const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const REPLAYING: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null };

const TODAY = "2026-12-12";

function buildService(statuses: readonly Status[] = [...STATUSES, REPLAYING], games: readonly LibraryGame[] = []) {
  const statusRepo = {
    listByUser: vi.fn(async () => statuses),
    rename: vi.fn(async (_userId: string, _statusId: string, _name: string) => undefined),
    savePositions: vi.fn(async (_userId: string, _positions: readonly StatusPosition[]) => undefined),
    setActive: vi.fn(async (_userId: string, _statusId: string, _active: boolean) => undefined),
    insert: vi.fn(async (_userId: string, value: NewStatus): Promise<Status> => ({ ...value, id: "nuevo" })),
    markRemoved: vi.fn(async (_userId: string, _statusId: string, _moves: readonly GameMove[]) => undefined),
    countGamesByStatus: vi.fn(async (_userId: string) => new Map([["rejugando", 2]])),
  };
  const gameRepo = { listLibrary: vi.fn(async (_userId: string) => games) };
  const clock = { today: () => TODAY };
  return { service: createStatusSettingsService({ statusRepo, gameRepo, clock }), statusRepo };
}

const REPLAYING_GAMES = [
  buildGame({ id: "hades", title: "Hades", status: REPLAYING }),
  buildGame({ id: "celeste", title: "Celeste", status: REPLAYING }),
  buildGame({ id: "frostpunk", title: "Frostpunk" }),
];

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
    const { service, statusRepo } = buildService(undefined, REPLAYING_GAMES);

    const remove = service.remove(USER_ID, "rejugando", null);

    await expect(remove).rejects.toThrow(StatusInUseError);
    await expect(remove).rejects.toMatchObject({ params: { count: 2 } });
    expect(statusRepo.markRemoved).not.toHaveBeenCalled();
  });

  it("Pasar y borrar", async () => {
    const { service, statusRepo } = buildService(undefined, REPLAYING_GAMES);

    await service.remove(USER_ID, "rejugando", "playing");

    const [, statusId, moves] = statusRepo.markRemoved.mock.calls[0];
    expect(statusId).toBe("rejugando");
    expect(moves.map(({ gameId, plan }) => [gameId, plan?.statusId, plan?.statusSince])).toEqual([
      ["hades", "playing", TODAY],
      ["celeste", "playing", TODAY],
    ]);
  });

  it("Estado sin juegos", async () => {
    const { service, statusRepo } = buildService();

    await service.remove(USER_ID, "rejugando", null);

    expect(statusRepo.markRemoved).toHaveBeenCalledWith(USER_ID, "rejugando", []);
  });

  it("un estado de fábrica no se borra", async () => {
    const { service, statusRepo } = buildService();

    const remove = service.remove(USER_ID, "tried", null);

    await expect(remove).rejects.toThrow(DefaultStatusRemovalError);
    expect(statusRepo.markRemoved).not.toHaveBeenCalled();
  });

  it.each([
    { name: "el estado a borrar", statusId: "ajeno", targetId: null },
    { name: "el destino", statusId: "rejugando", targetId: "ajeno" },
  ])("un id de otro usuario en $name da StatusNotFoundError", async ({ statusId, targetId }) => {
    const { service, statusRepo } = buildService(undefined, REPLAYING_GAMES);

    const remove = service.remove(USER_ID, statusId, targetId);

    await expect(remove).rejects.toThrow(StatusNotFoundError);
    expect(statusRepo.markRemoved).not.toHaveBeenCalled();
  });
});

describe("restoreName", () => {
  const renamed = STATUSES.map((status) => (status.systemKey === "abandoned" ? { ...status, name: "Lo dejé" } : status));

  it("Restaurar «Abandonado»", async () => {
    const { service, statusRepo } = buildService(renamed);

    const result = await service.restoreName(USER_ID, "abandoned");

    expect(result).toBe("renamed");
    expect(statusRepo.rename).toHaveBeenCalledWith(USER_ID, "abandoned", "Abandonado");
  });

  it("con su nombre de fábrica no escribe y lo informa", async () => {
    const { service, statusRepo } = buildService();

    const result = await service.restoreName(USER_ID, "abandoned");

    expect(result).toBe("unchanged");
    expect(statusRepo.rename).not.toHaveBeenCalled();
  });

  it("un estado propio no se restaura", async () => {
    const { service, statusRepo } = buildService();

    const restore = service.restoreName(USER_ID, "rejugando");

    await expect(restore).rejects.toThrow(OwnStatusRestoreError);
    expect(statusRepo.rename).not.toHaveBeenCalled();
  });

  it("si un estado propio ya se llama «Abandonado», no escribe", async () => {
    const own: Status = { ...REPLAYING, group: "dropped", name: "Abandonado" };
    const { service, statusRepo } = buildService([...renamed, own]);

    const restore = service.restoreName(USER_ID, "abandoned");

    await expect(restore).rejects.toThrow(StatusNameTakenError);
    expect(statusRepo.rename).not.toHaveBeenCalled();
  });
});

describe("countGames", () => {
  it("devuelve cuántos juegos tiene cada estado", async () => {
    const { service } = buildService();

    const counts = await service.countGames(USER_ID);

    expect(Object.fromEntries(counts)).toEqual({ rejugando: 2 });
  });
});
