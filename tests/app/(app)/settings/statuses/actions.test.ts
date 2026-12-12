import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addReasonAction,
  createStatusAction,
  moveStatusAction,
  removeReasonAction,
  removeStatusAction,
  renameReasonAction,
  renameStatusAction,
  restoreStatusNameAction,
  setStatusActiveAction,
} from "@/app/(app)/settings/statuses/actions";
import { StatusInUseError } from "@/model/status/errors";

const { requireSessionUser, service, reasons, revalidatePath } = vi.hoisted(() => ({
  reasons: {
    add: vi.fn(async () => ({ id: "nuevo" })),
    rename: vi.fn(async () => true),
    remove: vi.fn(async () => undefined),
  },
  requireSessionUser: vi.fn(async () => ({ id: "usuario", email: "lucas@example.com", name: null })),
  service: {
    rename: vi.fn(async () => "renamed"),
    restoreName: vi.fn(async () => "renamed"),
    move: vi.fn(async () => "moved"),
    setActive: vi.fn(async () => undefined),
    create: vi.fn(async () => ({ id: "nuevo" })),
    remove: vi.fn(async () => undefined),
  },
  revalidatePath: vi.fn(),
}));

vi.mock("@/security/session", () => ({ requireSessionUser }));
vi.mock("@/service/status/instance", () => ({ getStatusSettingsService: () => service, getReasonService: () => reasons }));
vi.mock("@/i18n/locale", () => ({ getRequestLocale: async () => "es" }));
vi.mock("next/cache", () => ({ revalidatePath }));

const STATUS_ID = "00000000-0000-4000-8000-0000000000c1";
const NAME_MESSAGE = "Poné un nombre de hasta 30 caracteres";

describe("acciones de Ajustes › Estados y motivos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renombra con el nombre sin espacios en los bordes y refresca toda la app", async () => {
    const name = "  Lo próximo ";

    const result = await renameStatusAction(STATUS_ID, name);

    expect(result).toEqual({ ok: true, data: "renamed" });
    expect(service.rename).toHaveBeenCalledWith("usuario", STATUS_ID, "Lo próximo");
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it.each([
    { name: "un nombre vacío", value: "   " },
    { name: "un nombre de más de 30 caracteres", value: "a".repeat(31) },
  ])("rechaza $name", async ({ value }) => {
    const name = value;

    const results = [await renameStatusAction(STATUS_ID, name), await createStatusAction("in_progress", name)];

    expect(results).toEqual([
      { ok: false, error: { code: "INVALID_REQUEST", message: NAME_MESSAGE } },
      { ok: false, error: { code: "INVALID_REQUEST", message: NAME_MESSAGE } },
    ]);
    expect(service.rename).not.toHaveBeenCalled();
    expect(service.create).not.toHaveBeenCalled();
  });

  it("rechaza una dirección inválida", async () => {
    const direction = "left";

    const result = await moveStatusAction(STATUS_ID, direction);

    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_REQUEST" } });
    expect(service.move).not.toHaveBeenCalled();
  });

  it("rechaza un id que no es uuid", async () => {
    const id = "rejugando";

    const results = [
      await removeStatusAction(id),
      await removeStatusAction(STATUS_ID, id),
      await setStatusActiveAction(id, false),
      await moveStatusAction(id, "up"),
      await restoreStatusNameAction(id),
    ];

    expect(results.every((result) => !result.ok)).toBe(true);
    expect(service.remove).not.toHaveBeenCalled();
    expect(service.setActive).not.toHaveBeenCalled();
    expect(service.restoreName).not.toHaveBeenCalled();
  });

  it("rechaza un grupo que no existe", async () => {
    const group = "wishlist";

    const result = await createStatusAction(group, "Rejugando");

    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_REQUEST" } });
  });

  it("los motivos: rechaza un nombre vacío o de más de 30 caracteres y un id que no es uuid", async () => {
    const results = [
      await addReasonAction("  "),
      await addReasonAction("a".repeat(31)),
      await renameReasonAction("bored", "Me cansé"),
      await removeReasonAction("bored"),
    ];

    expect(results.map((result) => result.ok)).toEqual([false, false, false, false]);
    expect(results[0]).toEqual({ ok: false, error: { code: "INVALID_REQUEST", message: "Poné un motivo de hasta 30 caracteres" } });
    expect(reasons.add).not.toHaveBeenCalled();
  });

  it("los motivos: agrega, renombra y quita con lo pedido", async () => {
    await addReasonAction(" Spoilers ");
    await renameReasonAction(STATUS_ID, "Me cansé");
    await removeReasonAction(STATUS_ID);

    expect(reasons.add).toHaveBeenCalledWith("usuario", "Spoilers");
    expect(reasons.rename).toHaveBeenCalledWith("usuario", STATUS_ID, "Me cansé");
    expect(reasons.remove).toHaveBeenCalledWith("usuario", STATUS_ID);
  });

  it("mueve, desactiva, crea y borra con lo pedido", async () => {
    await moveStatusAction(STATUS_ID, "down");
    await setStatusActiveAction(STATUS_ID, false);
    await createStatusAction("dropped", "Lo dejé por ahora");
    await removeStatusAction(STATUS_ID);
    await restoreStatusNameAction(STATUS_ID);

    expect(service.move).toHaveBeenCalledWith("usuario", STATUS_ID, "down");
    expect(service.setActive).toHaveBeenCalledWith("usuario", STATUS_ID, false);
    expect(service.create).toHaveBeenCalledWith("usuario", "dropped", "Lo dejé por ahora");
    expect(service.remove).toHaveBeenCalledWith("usuario", STATUS_ID, null);
    expect(service.restoreName).toHaveBeenCalledWith("usuario", STATUS_ID);
  });

  it("borra pasando los juegos al estado elegido", async () => {
    const target = "00000000-0000-4000-8000-0000000000c2";

    const result = await removeStatusAction(STATUS_ID, target);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(service.remove).toHaveBeenCalledWith("usuario", STATUS_ID, target);
  });

  it("si no pudo borrar, igual refresca la pantalla para traer la cantidad de juegos nueva", async () => {
    service.remove.mockRejectedValueOnce(new StatusInUseError({ count: 3 }));

    const result = await removeStatusAction(STATUS_ID);

    expect(result).toMatchObject({ ok: false, error: { code: "STATUS_IN_USE" } });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });
});
