import { describe, expect, it, vi } from "vitest";

import { GameNotFoundError } from "@/model/game/errors";
import type { NewPriceSeen } from "@/model/game/price-seen";
import { PriceCurrencyMissingError, PriceSeenNotFoundError } from "@/model/game/price-seen-errors";
import { createPriceSeenService, type PriceSeenInput } from "@/service/game/price-seen-service";

import { buildGame } from "../../model/game/library-fixtures";
import { clock, createFakeGameRepo, createFakeStoreRepo, fakeStoreResolver, TODAY, USER_ID } from "./fakes";

const BALATRO = buildGame({ id: "balatro", title: "Balatro" });

function input(overrides: Partial<PriceSeenInput> = {}): PriceSeenInput {
  return {
    store: { storeId: "steam" },
    url: "https://store.steampowered.com/app/2379780",
    price: 1000,
    currency: "ARS",
    seenOn: "2026-11-05",
    ...overrides,
  };
}

function buildService(storeRepo = createFakeStoreRepo()) {
  const priceSeenRepo = {
    add: vi.fn(async (_userId: string, _gameId: string, _value: NewPriceSeen) => undefined),
    update: vi.fn(async (_userId: string, priceSeenId: string, _value: NewPriceSeen) => {
      if (priceSeenId !== "anotado") {
        throw new PriceSeenNotFoundError();
      }
    }),
    remove: vi.fn(async () => undefined),
  };
  const service = createPriceSeenService({
    gameRepo: createFakeGameRepo([BALATRO]),
    priceSeenRepo,
    storeResolver: fakeStoreResolver(storeRepo),
    clock,
  });
  return { service, priceSeenRepo, storeRepo };
}

describe("add", () => {
  it("Con precio", async () => {
    const { service, priceSeenRepo } = buildService();

    await service.add(USER_ID, "balatro", input());

    expect(priceSeenRepo.add).toHaveBeenCalledWith(USER_ID, "balatro", {
      storeId: "steam",
      url: "https://store.steampowered.com/app/2379780",
      price: 1000,
      currency: "ARS",
      seenOn: "2026-11-05",
    });
  });

  it("Solo la tienda", async () => {
    const { service, priceSeenRepo } = buildService();

    await service.add(USER_ID, "balatro", input({ url: null, price: null, currency: null, seenOn: null }));

    expect(priceSeenRepo.add).toHaveBeenCalledWith(USER_ID, "balatro", {
      storeId: "steam",
      url: null,
      price: null,
      currency: null,
      seenOn: TODAY,
    });
  });

  it("Precio sin moneda", async () => {
    const { service, priceSeenRepo, storeRepo } = buildService();

    const adding = service.add(USER_ID, "balatro", input({ store: { otherName: "Humble" }, currency: null }));

    await expect(adding).rejects.toBeInstanceOf(PriceCurrencyMissingError);
    expect(priceSeenRepo.add).not.toHaveBeenCalled();
    expect(storeRepo.insertOwn).not.toHaveBeenCalled();
  });

  it("crea la tienda «Otra» después de validar", async () => {
    const { service, priceSeenRepo } = buildService();

    await service.add(USER_ID, "balatro", input({ store: { otherName: "Humble" } }));

    expect(priceSeenRepo.add).toHaveBeenCalledWith(USER_ID, "balatro", expect.objectContaining({ storeId: "propia-humble" }));
  });

  it("un juego de otro usuario da GameNotFoundError", async () => {
    const { service, priceSeenRepo } = buildService();

    const adding = service.add(USER_ID, "juego-de-otro", input());

    await expect(adding).rejects.toBeInstanceOf(GameNotFoundError);
    expect(priceSeenRepo.add).not.toHaveBeenCalled();
  });
});

describe("update", () => {
  it("guarda lo editado con la tienda resuelta", async () => {
    const { service, priceSeenRepo } = buildService();

    await service.update(USER_ID, "anotado", input({ price: 900, seenOn: TODAY }));

    expect(priceSeenRepo.update).toHaveBeenCalledWith(USER_ID, "anotado", expect.objectContaining({ price: 900, seenOn: TODAY }));
  });

  it("editar algo que no existe da PriceSeenNotFoundError", async () => {
    const { service } = buildService();

    const updating = service.update(USER_ID, "no-existe", input());

    await expect(updating).rejects.toBeInstanceOf(PriceSeenNotFoundError);
  });
});

describe("remove", () => {
  it("borra lo anotado del usuario", async () => {
    const { service, priceSeenRepo } = buildService();

    await service.remove(USER_ID, "anotado");

    expect(priceSeenRepo.remove).toHaveBeenCalledWith(USER_ID, "anotado");
  });
});
