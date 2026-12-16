import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { sentKey } from "@/model/notification/notice";
import {
  createNotificationLogRepository,
  type NotificationLogRepository,
} from "@/persistence/repository/notification/notification-log-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";

const GAME_PASS_CHARGE = "gp:2025-11-18";

describe("createNotificationLogRepository", () => {
  let database: TestDatabase;
  let log: NotificationLogRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    log = createNotificationLogRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("anota un aviso la primera vez y la segunda dice que ya estaba", async () => {
    const first = await log.claim(USER_A, "charge", GAME_PASS_CHARGE);

    const second = await log.claim(USER_A, "charge", GAME_PASS_CHARGE);

    expect([first, second]).toEqual([true, false]);
  });

  it("la misma clave con otro tipo es otro aviso", async () => {
    await log.claim(USER_A, "charge", GAME_PASS_CHARGE);

    const expiry = await log.claim(USER_A, "expiry", GAME_PASS_CHARGE);

    expect(expiry).toBe(true);
  });

  it("dos anotaciones a la vez del mismo aviso: solo una gana", async () => {
    const claims = [log.claim(USER_A, "epic_free", "ns:oferta:2025-12-11"), log.claim(USER_A, "epic_free", "ns:oferta:2025-12-11")];

    const results = await Promise.all(claims);

    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("lista lo ya avisado como claves con su tipo", async () => {
    await log.claim(USER_A, "charge", GAME_PASS_CHARGE);

    const sent = await log.listSentKeys(USER_A);

    expect(sent).toEqual(new Set([sentKey("charge", GAME_PASS_CHARGE)]));
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    await log.claim(USER_B, "charge", GAME_PASS_CHARGE);

    const sentToA = await log.listSentKeys(USER_A);
    const claimedByA = await log.claim(USER_A, "charge", GAME_PASS_CHARGE);

    expect(sentToA).toEqual(new Set());
    expect(claimedByA).toBe(true);
    expect(await log.listSentKeys(USER_B)).toEqual(new Set([sentKey("charge", GAME_PASS_CHARGE)]));
  });
});
