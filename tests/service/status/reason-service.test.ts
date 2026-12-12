import { describe, expect, it, vi } from "vitest";

import { ReasonNameTakenError, ReasonNotFoundError } from "@/model/status/errors";
import { DEFAULT_REASONS, type NewReason, type Reason } from "@/model/status/reason";
import { createReasonService } from "@/service/status/reason-service";

const USER_ID = "usuario";
const REASONS: readonly Reason[] = DEFAULT_REASONS.map((value) => ({ ...value, id: value.systemKey ?? "" }));

function buildService(reasons: readonly Reason[] = REASONS, hasAny = true) {
  const reasonRepo = {
    listByUser: vi.fn(async () => reasons),
    hasAny: vi.fn(async () => hasAny),
    insertDefaults: vi.fn(async (_userId: string, _defaults: readonly NewReason[]) => undefined),
    insert: vi.fn(async (_userId: string, value: NewReason): Promise<Reason> => ({ ...value, id: "nuevo" })),
    rename: vi.fn(async (_userId: string, _reasonId: string, _name: string) => undefined),
    markRemoved: vi.fn(async (_userId: string, _reasonId: string) => undefined),
  };
  return { service: createReasonService({ reasonRepo }), reasonRepo };
}

describe("ReasonService", () => {
  it("al primer uso crea los de fábrica", async () => {
    const { service, reasonRepo } = buildService([], false);

    await service.listReasons(USER_ID);

    expect(reasonRepo.insertDefaults).toHaveBeenCalledWith(USER_ID, DEFAULT_REASONS);
  });

  it("agrega al final", async () => {
    const { service, reasonRepo } = buildService();

    await service.add(USER_ID, "Me lo spoilearon");

    expect(reasonRepo.insert).toHaveBeenCalledWith(USER_ID, { name: "Me lo spoilearon", position: 7, systemKey: null });
  });

  it("un nombre repetido no se agrega", async () => {
    const { service, reasonRepo } = buildService();

    const add = service.add(USER_ID, "muy dificil");

    await expect(add).rejects.toThrow(ReasonNameTakenError);
    expect(reasonRepo.insert).not.toHaveBeenCalled();
  });

  it("renombrar con el mismo nombre no escribe", async () => {
    const { service, reasonRepo } = buildService();

    const changed = await service.rename(USER_ID, "bored", "Me aburrió ");

    expect(changed).toBe(false);
    expect(reasonRepo.rename).not.toHaveBeenCalled();
  });

  it("un motivo ajeno da ReasonNotFoundError", async () => {
    const { service, reasonRepo } = buildService();

    const remove = service.remove(USER_ID, "ajeno");

    await expect(remove).rejects.toThrow(ReasonNotFoundError);
    expect(reasonRepo.markRemoved).not.toHaveBeenCalled();
  });
});
