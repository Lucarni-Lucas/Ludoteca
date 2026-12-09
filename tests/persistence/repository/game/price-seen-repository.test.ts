import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { NewPriceSeen } from "@/model/game/price-seen";
import type { Status } from "@/model/status/status";
import type { Store } from "@/model/store/store";
import { createPriceSeenRepository, type PriceSeenRepository } from "@/persistence/repository/game/price-seen-repository";
import { priceSeen } from "@/persistence/sql/game/price-seen";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { MISSING_ID, USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, steamOf } from "./game-fixtures";

function noted(storeId: string, overrides: Partial<NewPriceSeen> = {}): NewPriceSeen {
  return {
    storeId,
    url: "https://store.steampowered.com/app/2379780",
    price: 1000,
    currency: "ARS",
    seenOn: "2026-11-05",
    ...overrides,
  };
}

describe("createPriceSeenRepository", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let prices: PriceSeenRepository;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];
  let steam: Store;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    prices = createPriceSeenRepository(database.db);
    statusesA = await seedStatuses(repositories, USER_A);
    statusesB = await seedStatuses(repositories, USER_B);
    steam = await steamOf(repositories, USER_A);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function addGame(userId = USER_A, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(2379780, "Balatro"), entry(statuses));
    return gameId;
  }

  async function onlyPriceSeen(userId: string, gameId: string) {
    const game = await repositories.games.findById(userId, gameId);
    return game?.pricesSeen ?? [];
  }

  it("guarda lo anotado con precio y lo devuelve con el nombre de la tienda", async () => {
    const gameId = await addGame();

    await prices.add(USER_A, gameId, noted(steam.id));

    const [saved] = await onlyPriceSeen(USER_A, gameId);
    expect(saved).toMatchObject({
      storeId: steam.id,
      storeName: "Steam",
      url: "https://store.steampowered.com/app/2379780",
      price: 1000,
      currency: "ARS",
      seenOn: "2026-11-05",
    });
  });

  it("guarda lo anotado sin precio", async () => {
    const gameId = await addGame();

    await prices.add(USER_A, gameId, noted(steam.id, { url: null, price: null, currency: null }));

    const [saved] = await onlyPriceSeen(USER_A, gameId);
    expect(saved).toMatchObject({ url: null, price: null, currency: null });
  });

  it("19.99 vuelve 19.99", async () => {
    const gameId = await addGame();

    await prices.add(USER_A, gameId, noted(steam.id, { price: 19.99, currency: "USD" }));

    const [saved] = await onlyPriceSeen(USER_A, gameId);
    // Sin redondeos de punto flotante: el texto del número es el que se guardó.
    expect(String(saved.price)).toBe("19.99");
  });

  it("la biblioteca trae lo anotado de cada juego, lo más reciente primero", async () => {
    const gameId = await addGame();
    await prices.add(USER_A, gameId, noted(steam.id, { seenOn: "2026-09-01", price: 1200 }));
    await prices.add(USER_A, gameId, noted(steam.id, { seenOn: "2026-11-05", price: 1000 }));

    const [game] = await repositories.games.listLibrary(USER_A);

    expect(game.pricesSeen?.map(({ price }) => price)).toEqual([1000, 1200]);
  });

  it("un juego sin nada anotado vuelve sin `pricesSeen`", async () => {
    const gameId = await addGame();

    const game = await repositories.games.findById(USER_A, gameId);

    expect(game).not.toHaveProperty("pricesSeen");
  });

  it("editar cambia lo anotado", async () => {
    const gameId = await addGame();
    await prices.add(USER_A, gameId, noted(steam.id));
    const [saved] = await onlyPriceSeen(USER_A, gameId);

    await prices.update(USER_A, saved.id, noted(steam.id, { price: 900, seenOn: "2026-12-09" }));

    const [edited] = await onlyPriceSeen(USER_A, gameId);
    expect(edited).toMatchObject({ id: saved.id, price: 900, seenOn: "2026-12-09" });
  });

  it("borrar quita lo anotado", async () => {
    const gameId = await addGame();
    await prices.add(USER_A, gameId, noted(steam.id));
    const [saved] = await onlyPriceSeen(USER_A, gameId);

    await prices.remove(USER_A, saved.id);

    expect(await onlyPriceSeen(USER_A, gameId)).toEqual([]);
  });

  it("editar o borrar algo que no existe lo informa", async () => {
    const update = prices.update(USER_A, MISSING_ID, noted(steam.id));
    const remove = prices.remove(USER_A, MISSING_ID);

    await expect(update).rejects.toMatchObject({ code: "PRICE_SEEN_NOT_FOUND" });
    await expect(remove).rejects.toMatchObject({ code: "PRICE_SEEN_NOT_FOUND" });
  });

  it("quitar el juego borra lo anotado", async () => {
    const gameId = await addGame();
    await prices.add(USER_A, gameId, noted(steam.id));

    await repositories.games.removeFromLibrary(USER_A, { libraryGameId: gameId, catalogGameIdToDelete: null });

    expect(await database.db.select().from(priceSeen)).toEqual([]);
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it("no anota en un juego del B", async () => {
      const gameOfB = await addGame(USER_B, statusesB);

      const add = prices.add(USER_A, gameOfB, noted(steam.id));

      await expect(add).rejects.toMatchObject({ code: "GAME_NOT_FOUND" });
      expect(await onlyPriceSeen(USER_B, gameOfB)).toEqual([]);
    });

    it("no ve, no edita ni borra lo anotado por el B", async () => {
      const gameOfB = await addGame(USER_B, statusesB);
      await prices.add(USER_B, gameOfB, noted(steam.id));
      const [ofB] = await onlyPriceSeen(USER_B, gameOfB);

      const update = prices.update(USER_A, ofB.id, noted(steam.id, { price: 1 }));
      const remove = prices.remove(USER_A, ofB.id);

      await expect(update).rejects.toMatchObject({ code: "PRICE_SEEN_NOT_FOUND" });
      await expect(remove).rejects.toMatchObject({ code: "PRICE_SEEN_NOT_FOUND" });
      expect(await repositories.games.listLibrary(USER_A)).toEqual([]);
      expect(await onlyPriceSeen(USER_B, gameOfB)).toEqual([ofB]);
    });
  });
});
