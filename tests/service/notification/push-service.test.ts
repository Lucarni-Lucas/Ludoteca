import { describe, expect, it } from "vitest";

import { PushDeviceNotFoundError, PushEndpointNotAllowedError, PushNotConfiguredError } from "@/model/notification/errors";
import { createPushService } from "@/service/notification/push-service";

import { CELU, createFakeDevices, createFakePush, PC } from "./fakes";

const USER_ID = "usuario";
const TEST_PAYLOAD = { title: "Las notificaciones de Ludoteca andan", body: "", url: "/settings/notices", tag: "test" };

function build(devices = createFakeDevices(), push = createFakePush()) {
  return { service: createPushService({ devices, push, testPayload: () => TEST_PAYLOAD }), devices, push };
}

describe("createPushService", () => {
  it("Activar en el celu", async () => {
    const { service } = build();

    await service.saveDevice(USER_ID, CELU);

    expect(await service.getStatus(USER_ID)).toEqual({ publicKey: "clave-publica", deviceCount: 1 });
  });

  it("Ningún dispositivo", async () => {
    const { service } = build();

    const status = await service.getStatus(USER_ID);

    expect(status.deviceCount).toBe(0);
  });

  it("Notificación de prueba", async () => {
    const { service, push } = build(createFakeDevices([[USER_ID, CELU], [USER_ID, PC]]));

    await service.sendTest(USER_ID, CELU.endpoint, "es");

    expect(push.sent).toEqual([[CELU.endpoint, TEST_PAYLOAD]]);
  });

  it("Desactivar en un dispositivo", async () => {
    const { service, devices } = build(createFakeDevices([[USER_ID, CELU], [USER_ID, PC]]));

    await service.removeDevice(USER_ID, PC.endpoint);

    expect(devices.rows()).toEqual([[USER_ID, CELU]]);
  });

  it("no guarda un dispositivo de un servicio desconocido", async () => {
    const { service, devices } = build();

    const saving = service.saveDevice(USER_ID, { ...CELU, endpoint: "https://desconocido.test/push" });

    await expect(saving).rejects.toBeInstanceOf(PushEndpointNotAllowedError);
    expect(devices.rows()).toEqual([]);
  });

  it("sin claves no guarda nada y la prueba de un dispositivo sin avisos da su error", async () => {
    const unconfigured = build(createFakeDevices(), createFakePush({ configured: false }));
    const configured = build();

    const saving = unconfigured.service.saveDevice(USER_ID, CELU);
    const testing = configured.service.sendTest(USER_ID, CELU.endpoint, "es");

    await expect(saving).rejects.toBeInstanceOf(PushNotConfiguredError);
    await expect(testing).rejects.toBeInstanceOf(PushDeviceNotFoundError);
  });

  it("si la prueba da 410 borra el dispositivo y lo dice", async () => {
    const { service, devices } = build(createFakeDevices([[USER_ID, CELU]]), createFakePush({ gone: [CELU.endpoint] }));

    const testing = service.sendTest(USER_ID, CELU.endpoint, "es");

    await expect(testing).rejects.toMatchObject({ code: "PUSH_SUBSCRIPTION_GONE" });
    expect(devices.rows()).toEqual([]);
  });
});
