import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createPushSubscriptionRepository,
  type PushSubscriptionRepository,
} from "@/persistence/repository/notification/push-subscription-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";

const CELU = { endpoint: "https://fcm.googleapis.com/fcm/send/celu", p256dh: "clave-celu", auth: "secreto-celu" };
const PC = { endpoint: "https://updates.push.services.mozilla.com/wpush/v2/pc", p256dh: "clave-pc", auth: "secreto-pc" };

describe("createPushSubscriptionRepository", () => {
  let database: TestDatabase;
  let devices: PushSubscriptionRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    devices = createPushSubscriptionRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("guarda un dispositivo y lo lista con sus claves", async () => {
    await devices.save(USER_A, CELU);

    const listed = await devices.listByUser(USER_A);

    expect(listed).toEqual([CELU]);
    expect(await devices.countByUser(USER_A)).toBe(1);
  });

  it("un mismo endpoint guardado dos veces es una sola fila, con las claves nuevas", async () => {
    await devices.save(USER_A, CELU);

    await devices.save(USER_A, { ...CELU, p256dh: "clave-renovada" });

    expect(await devices.listByUser(USER_A)).toEqual([{ ...CELU, p256dh: "clave-renovada" }]);
  });

  it("quita un dispositivo y dice si había algo para quitar", async () => {
    await devices.save(USER_A, CELU);
    await devices.save(USER_A, PC);

    const removed = await devices.remove(USER_A, PC.endpoint);
    const again = await devices.remove(USER_A, PC.endpoint);

    expect([removed, again]).toEqual([true, false]);
    expect(await devices.listByUser(USER_A)).toEqual([CELU]);
  });

  it("encuentra un dispositivo por su endpoint", async () => {
    await devices.save(USER_A, CELU);

    const found = await devices.findByEndpoint(USER_A, CELU.endpoint);
    const missing = await devices.findByEndpoint(USER_A, PC.endpoint);

    expect([found, missing]).toEqual([CELU, null]);
  });

  it("lista una vez a cada usuario con dispositivos, para el cron", async () => {
    await devices.save(USER_A, CELU);
    await devices.save(USER_A, PC);
    await devices.save(USER_B, CELU);

    const users = await devices.listUsersWithDevices();

    expect([...users].sort()).toEqual([USER_A, USER_B].sort());
  });

  it("el usuario A no ve ni cambia nada del B, aunque compartan el navegador", async () => {
    await devices.save(USER_B, CELU);

    await devices.save(USER_A, { ...CELU, auth: "secreto-de-a" });
    const removedByA = await devices.remove(USER_A, PC.endpoint);
    const seenByA = await devices.findByEndpoint(USER_A, PC.endpoint);

    expect(await devices.listByUser(USER_B)).toEqual([CELU]);
    expect(await devices.listByUser(USER_A)).toEqual([{ ...CELU, auth: "secreto-de-a" }]);
    expect([removedByA, seenByA]).toEqual([false, null]);
  });
});
