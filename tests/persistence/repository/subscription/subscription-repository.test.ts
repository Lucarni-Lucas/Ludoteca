import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SubscriptionNotFoundError } from "@/model/subscription/errors";
import {
  createSubscriptionRepository,
  type SubscriptionRepository,
} from "@/persistence/repository/subscription/subscription-repository";
import { subscription } from "@/persistence/sql/subscription/subscription";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { MISSING_ID, USER_A, USER_B } from "../users";
import { GAME_PASS, UBISOFT } from "./subscription-fixtures";

describe("createSubscriptionRepository", () => {
  let database: TestDatabase;
  let subscriptions: SubscriptionRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    subscriptions = createSubscriptionRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("guarda y lee una que se renueva campo a campo", async () => {
    const created = await subscriptions.create(USER_A, GAME_PASS);

    const found = await subscriptions.findById(USER_A, created.id);

    expect(found).toEqual({ ...GAME_PASS, id: created.id, endedOn: null });
  });

  it("guarda y lee una que no se renueva campo a campo", async () => {
    const created = await subscriptions.create(USER_A, UBISOFT);

    const found = await subscriptions.findById(USER_A, created.id);

    expect(found).toEqual({ ...UBISOFT, id: created.id, endedOn: null });
  });

  it("lista las del usuario por nombre", async () => {
    await subscriptions.create(USER_A, UBISOFT);
    await subscriptions.create(USER_A, GAME_PASS);

    const list = await subscriptions.listByUser(USER_A);

    expect(list.map((subscription) => subscription.name)).toEqual(["Game Pass", "Ubisoft+"]);
  });

  it("edita una suscripción y cambia el precio de una que se renueva", async () => {
    const created = await subscriptions.create(USER_A, GAME_PASS);

    await subscriptions.update(USER_A, created.id, { ...GAME_PASS, name: "PC Game Pass", nextChargeOn: "2025-11-20", billingDay: 20 });
    await subscriptions.updatePrice(USER_A, created.id, 1200.5);
    const found = await subscriptions.findById(USER_A, created.id);

    expect(found).toMatchObject({ name: "PC Game Pass", nextChargeOn: "2025-11-20", billingDay: 20, price: 1200.5 });
  });

  it("guarda un precio vacío", async () => {
    const created = await subscriptions.create(USER_A, GAME_PASS);

    await subscriptions.updatePrice(USER_A, created.id, null);

    expect(await subscriptions.findById(USER_A, created.id)).toMatchObject({ price: null });
  });

  it("no cambia el precio de una que no existe ni de una que no se renueva", async () => {
    const ubisoft = await subscriptions.create(USER_A, UBISOFT);

    const missing = subscriptions.updatePrice(USER_A, MISSING_ID, 10);
    const prepaid = subscriptions.updatePrice(USER_A, ubisoft.id, 10);

    await expect(missing).rejects.toBeInstanceOf(SubscriptionNotFoundError);
    await expect(prepaid).rejects.toBeInstanceOf(SubscriptionNotFoundError);
  });

  it("lista las activas de todos los usuarios para el cron, sin las terminadas", async () => {
    await subscriptions.create(USER_A, GAME_PASS);
    const ended = await subscriptions.create(USER_B, UBISOFT);
    await subscriptions.create(USER_B, GAME_PASS);
    await database.db.update(subscription).set({ endedOn: "2025-11-22" }).where(eq(subscription.id, ended.id));

    const active = await subscriptions.listAllActive();

    expect(active.map(({ userId, subscription }) => [userId, subscription.name]).sort()).toEqual([
      [USER_A, "Game Pass"],
      [USER_B, "Game Pass"],
    ]);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    const ofB = await subscriptions.create(USER_B, GAME_PASS);

    const seenByA = await subscriptions.findById(USER_A, ofB.id);
    const listedByA = await subscriptions.listByUser(USER_A);
    const updating = subscriptions.update(USER_A, ofB.id, { ...GAME_PASS, name: "Robada" });
    const pricing = subscriptions.updatePrice(USER_A, ofB.id, 1);

    expect(seenByA).toBeNull();
    expect(listedByA).toEqual([]);
    await expect(updating).rejects.toBeInstanceOf(SubscriptionNotFoundError);
    await expect(pricing).rejects.toBeInstanceOf(SubscriptionNotFoundError);
    expect(await subscriptions.findById(USER_B, ofB.id)).toMatchObject({ name: "Game Pass", price: 1000 });
  });
});
