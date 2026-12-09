import { beforeEach, describe, expect, it, vi } from "vitest";

import { addPriceSeenAction, removePriceSeenAction } from "@/app/(app)/games/[id]/buy-actions";

const { requireSessionUser, add, remove, revalidatePath } = vi.hoisted(() => ({
  requireSessionUser: vi.fn(async () => ({ id: "usuario", email: "lucas@example.com", name: null })),
  add: vi.fn(async () => undefined),
  remove: vi.fn(async () => undefined),
  revalidatePath: vi.fn(),
}));

vi.mock("@/security/session", () => ({ requireSessionUser }));
vi.mock("@/service/game/instance", () => ({ getPriceSeenService: () => ({ add, remove }) }));
vi.mock("next/cache", () => ({ revalidatePath }));

const GAME_ID = "00000000-0000-4000-8000-00000000000a";
const STORE_ID = "00000000-0000-4000-8000-00000000000b";
const VALUES = { storeId: STORE_ID, otherStoreName: "", url: "", price: "1000", currency: "ars", seenOn: "" };

describe("acciones de «Dónde comprarlo»", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("la moneda en minúsculas llega en mayúsculas al servicio", async () => {
    const values = VALUES;

    const result = await addPriceSeenAction(GAME_ID, values);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(add).toHaveBeenCalledWith("usuario", GAME_ID, {
      store: { storeId: STORE_ID },
      url: null,
      price: 1000,
      currency: "ARS",
      seenOn: null,
    });
  });

  it("con «Otra» manda el nombre escrito", async () => {
    const values = { ...VALUES, storeId: "", otherStoreName: "Humble" };

    await addPriceSeenAction(GAME_ID, values);

    expect(add).toHaveBeenCalledWith("usuario", GAME_ID, expect.objectContaining({ store: { otherName: "Humble" } }));
  });

  it("refresca la ficha, la biblioteca y «¿Lo tengo?»", async () => {
    const id = "00000000-0000-4000-8000-0000000000c1";

    await removePriceSeenAction(GAME_ID, id);

    expect(remove).toHaveBeenCalledWith("usuario", id);
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([`/games/${GAME_ID}`, "/library", "/check"]);
  });
});
