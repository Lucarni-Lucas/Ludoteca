import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { markCopyLost } from "@/model/copy/copy";
import { createSubscriptionRepository } from "@/persistence/repository/subscription/subscription-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, steamOf } from "../game/game-fixtures";
import { addSubscriptionCopy, copyRow, GAME_PASS } from "../subscription/subscription-fixtures";
import { USER_A, USER_B } from "../users";

describe("copias de una suscripción", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let gamePassId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    gamePassId = (await createSubscriptionRepository(database.db).create(USER_A, GAME_PASS)).id;
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("Vincular una copia", async () => {
    const forza = await addSubscriptionCopy(database, repositories, USER_A, "Forza Horizon 5", null);

    const linked = await repositories.copies.linkSubscription(USER_A, [forza.copy.id], gamePassId);

    expect(linked).toBe(1);
    expect((await repositories.games.findById(USER_A, forza.gameId))?.copies[0]).toMatchObject({ subscriptionId: gamePassId });
  });

  it("Vincular varias", async () => {
    const forza = await addSubscriptionCopy(database, repositories, USER_A, "Forza Horizon 5", null);
    const hiFiRush = await addSubscriptionCopy(database, repositories, USER_A, "Hi-Fi Rush", null);

    await repositories.copies.linkSubscription(USER_A, [forza.copy.id, hiFiRush.copy.id], gamePassId);
    const copies = await repositories.copies.listSubscriptionCopies(USER_A);

    expect(copies.map((copy) => [copy.gameTitle, copy.storeName, copy.subscriptionId])).toEqual([
      ["Forza Horizon 5", "Game Pass", gamePassId],
      ["Hi-Fi Rush", "Game Pass", gamePassId],
    ]);
  });

  it("desvincula con null y no vincula una copia que no es Suscripción", async () => {
    const forza = await addSubscriptionCopy(database, repositories, USER_A, "Forza Horizon 5", gamePassId);
    const statuses = await repositories.statuses.listByUser(USER_A);
    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(9001, "Hades"), entry(statuses));
    const steamId = (await steamOf(repositories, USER_A)).id;
    await repositories.copies.addCopy(USER_A, gameId, { storeId: steamId, kind: "purchased", acquiredOn: null, familyOwner: null });
    const hadesCopy = (await repositories.games.findById(USER_A, gameId))?.copies[0];

    await repositories.copies.linkSubscription(USER_A, [forza.copy.id], null);
    const notSubscription = await repositories.copies.linkSubscription(USER_A, [hadesCopy?.id ?? ""], gamePassId);

    expect(await copyRow(database, forza.copy.id)).toMatchObject({ subscriptionId: null });
    expect(notSubscription).toBe(0);
  });

  it("lista también las copias «Ya no lo tengo», con su motivo, y no las de otro tipo", async () => {
    const hiFiRush = await addSubscriptionCopy(database, repositories, USER_A, "Hi-Fi Rush", gamePassId);
    await repositories.copies.markLost(USER_A, hiFiRush.copy.id, markCopyLost("2025-10-01", "left_catalog"));

    const copies = await repositories.copies.listSubscriptionCopies(USER_A);

    expect(copies).toEqual([
      expect.objectContaining({ gameTitle: "Hi-Fi Rush", lostAt: "2025-10-01", lostReason: "left_catalog", subscriptionId: gamePassId }),
    ]);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    const forzaB = await addSubscriptionCopy(database, repositories, USER_B, "Forza Horizon 5", null);

    const listedByA = await repositories.copies.listSubscriptionCopies(USER_A);
    const linkedByA = await repositories.copies.linkSubscription(USER_A, [forzaB.copy.id], gamePassId);

    expect(listedByA).toEqual([]);
    expect(linkedByA).toBe(0);
    expect(await copyRow(database, forzaB.copy.id)).toMatchObject({ subscriptionId: null });
  });
});
