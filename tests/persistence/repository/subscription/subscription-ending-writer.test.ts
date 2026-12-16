import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { markCopyLost } from "@/model/copy/copy";
import { SubscriptionNotActiveError } from "@/model/subscription/errors";
import {
  createSubscriptionEndingWriter,
  type SubscriptionEndingWriter,
} from "@/persistence/repository/subscription/subscription-ending-writer";
import {
  createSubscriptionRepository,
  type SubscriptionRepository,
} from "@/persistence/repository/subscription/subscription-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, type Repositories } from "../game/game-fixtures";
import { USER_A, USER_B } from "../users";
import { addSubscriptionCopy, copyRow, GAME_PASS, UBISOFT } from "./subscription-fixtures";

const ENDED_ON = "2025-11-20";

describe("createSubscriptionEndingWriter", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let subscriptions: SubscriptionRepository;
  let writer: SubscriptionEndingWriter;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    subscriptions = createSubscriptionRepository(database.db);
    writer = createSubscriptionEndingWriter(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("Cancelar Game Pass", async () => {
    const gamePass = await subscriptions.create(USER_A, GAME_PASS);
    const ori = await addSubscriptionCopy(database, repositories, USER_A, "Ori", gamePass.id);

    await writer.end(USER_A, gamePass.id, { endedOn: ENDED_ON, lostCopyIds: [ori.copy.id] });

    expect(await subscriptions.findById(USER_A, gamePass.id)).toMatchObject({ endedOn: ENDED_ON });
    expect(await copyRow(database, ori.copy.id)).toMatchObject({
      lostAt: ENDED_ON,
      lostReason: "subscription_ended",
      subscriptionId: gamePass.id,
    });
  });

  it("Vence una prepaga", async () => {
    const ubisoft = await subscriptions.create(USER_A, UBISOFT);
    const game = await addSubscriptionCopy(database, repositories, USER_A, "Assassin's Creed Mirage", ubisoft.id);

    await writer.settle(USER_A, { charges: [], ends: [{ id: ubisoft.id, plan: { endedOn: "2025-11-22", lostCopyIds: [game.copy.id] } }] });

    expect(await subscriptions.findById(USER_A, ubisoft.id)).toMatchObject({ endedOn: "2025-11-22" });
    expect(await copyRow(database, game.copy.id)).toMatchObject({ lostAt: "2025-11-22", lostReason: "subscription_ended" });
  });

  it("pone al día el próximo cobro", async () => {
    const gamePass = await subscriptions.create(USER_A, GAME_PASS);

    await writer.settle(USER_A, { charges: [{ id: gamePass.id, nextChargeOn: "2025-12-18" }], ends: [] });

    expect(await subscriptions.findById(USER_A, gamePass.id)).toMatchObject({ nextChargeOn: "2025-12-18", endedOn: null });
  });

  it("Volver a Game Pass", async () => {
    const gamePass = await subscriptions.create(USER_A, GAME_PASS);
    const ori = await addSubscriptionCopy(database, repositories, USER_A, "Ori", gamePass.id);
    await writer.end(USER_A, gamePass.id, { endedOn: ENDED_ON, lostCopyIds: [ori.copy.id] });

    await writer.reactivate(USER_A, gamePass.id, { recoveredCopyIds: [ori.copy.id], expiresOn: null }, "2025-12-18");

    expect(await subscriptions.findById(USER_A, gamePass.id)).toMatchObject({ endedOn: null, nextChargeOn: "2025-12-18" });
    expect(await copyRow(database, ori.copy.id)).toMatchObject({ lostAt: null, lostReason: null });
  });

  it("no toca una copia con «Salió del catálogo» al terminar ni al reactivar", async () => {
    const gamePass = await subscriptions.create(USER_A, GAME_PASS);
    const hiFiRush = await addSubscriptionCopy(database, repositories, USER_A, "Hi-Fi Rush", gamePass.id);
    await repositories.copies.markLost(USER_A, hiFiRush.copy.id, markCopyLost("2025-10-01", "left_catalog"));

    await writer.end(USER_A, gamePass.id, { endedOn: ENDED_ON, lostCopyIds: [hiFiRush.copy.id] });
    await writer.reactivate(USER_A, gamePass.id, { recoveredCopyIds: [hiFiRush.copy.id], expiresOn: null }, null);

    expect(await copyRow(database, hiFiRush.copy.id)).toMatchObject({
      lostAt: "2025-10-01",
      lostReason: "left_catalog",
      subscriptionId: gamePass.id,
    });
  });

  it("si falla a la mitad no queda nada a medias", async () => {
    const gamePass = await subscriptions.create(USER_A, GAME_PASS);
    const ubisoft = await subscriptions.create(USER_A, UBISOFT);
    await writer.end(USER_A, ubisoft.id, { endedOn: "2025-11-22", lostCopyIds: [] });

    const settling = writer.settle(USER_A, {
      charges: [{ id: gamePass.id, nextChargeOn: "2025-12-18" }],
      ends: [{ id: ubisoft.id, plan: { endedOn: "2025-11-22", lostCopyIds: [] } }],
    });

    await expect(settling).rejects.toBeInstanceOf(SubscriptionNotActiveError);
    expect(await subscriptions.findById(USER_A, gamePass.id)).toMatchObject({ nextChargeOn: "2025-11-18" });
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    const gamePassA = await subscriptions.create(USER_A, GAME_PASS);
    const gamePassB = await subscriptions.create(USER_B, GAME_PASS);
    const oriB = await addSubscriptionCopy(database, repositories, USER_B, "Ori", gamePassB.id);

    const endingB = writer.end(USER_A, gamePassB.id, { endedOn: ENDED_ON, lostCopyIds: [oriB.copy.id] });
    await writer.end(USER_A, gamePassA.id, { endedOn: ENDED_ON, lostCopyIds: [oriB.copy.id] });

    await expect(endingB).rejects.toBeInstanceOf(SubscriptionNotActiveError);
    expect(await subscriptions.findById(USER_B, gamePassB.id)).toMatchObject({ endedOn: null });
    expect(await copyRow(database, oriB.copy.id)).toMatchObject({ lostAt: null });
  });
});
