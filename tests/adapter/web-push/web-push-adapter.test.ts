import { createECDH, randomBytes } from "node:crypto";

import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { generateVAPIDKeys } from "web-push";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PushDeliveryError, PushSubscriptionGoneError } from "@/adapter/web-push/errors";
import { createWebPushAdapter } from "@/adapter/web-push/web-push-adapter";
import type { WebPushEnv } from "@/config/env";
import { PushEndpointNotAllowedError, PushNotConfiguredError } from "@/model/notification/errors";

const ENDPOINT = "https://fcm.googleapis.com/fcm/send/celu-de-prueba";
const VAPID = generateVAPIDKeys();
const ENV: WebPushEnv = {
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: VAPID.publicKey,
  VAPID_PRIVATE_KEY: VAPID.privateKey,
  VAPID_SUBJECT: "mailto:prueba@ludoteca.test",
  WEB_PUSH_ALLOWED_HOSTS: ["fcm.googleapis.com"],
};

/** Las claves que daría un navegador al suscribirse: una pública P-256 y un secreto de 16 bytes. */
function browserKeys() {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { p256dh: ecdh.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") };
}

const DEVICE = { endpoint: ENDPOINT, ...browserKeys() };
const PAYLOAD = { title: "Game Pass te cobra ARS 1000 en 3 días", body: "El 18 nov", url: "/subscriptions", tag: "charge:gp" };

const server = setupServer();
const warn = vi.spyOn(console, "warn");

function adapter(timeoutMs?: number) {
  return createWebPushAdapter({ getEnv: () => ENV, timeoutMs });
}

function respond(status: number) {
  server.use(http.post(ENDPOINT, () => new HttpResponse(null, { status })));
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  server.resetHandlers();
  warn.mockReset();
  warn.mockImplementation(() => undefined);
});

afterAll(() => {
  server.close();
  vi.restoreAllMocks();
});

describe("send", () => {
  it("manda el aviso cifrado con aes128gcm, un día de vida y la firma VAPID", async () => {
    const requests: Request[] = [];
    server.use(
      http.post(ENDPOINT, ({ request }) => {
        requests.push(request.clone());
        return new HttpResponse(null, { status: 201 });
      }),
    );

    await adapter().send(DEVICE, PAYLOAD);

    const [request] = requests;
    expect(request.headers.get("content-encoding")).toBe("aes128gcm");
    expect(request.headers.get("ttl")).toBe("86400");
    expect(request.headers.get("authorization")).toMatch(/^vapid t=.+, k=/);
    const body = new Uint8Array(await request.arrayBuffer());
    expect(body.byteLength).toBeGreaterThan(0);
    expect(new TextDecoder().decode(body)).not.toContain("Game Pass");
  });

  it.each([404, 410])("un %s dice que el dispositivo ya no existe", async (status) => {
    respond(status);

    const sending = adapter().send(DEVICE, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushSubscriptionGoneError);
  });

  it.each([403, 429, 500])("un %s es una falla del envío, sin borrar el dispositivo", async (status) => {
    respond(status);

    const sending = adapter().send(DEVICE, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushDeliveryError);
  });

  it("si el servicio no responde a tiempo es una falla del envío", async () => {
    server.use(
      http.post(ENDPOINT, async () => {
        await delay(200);
        return new HttpResponse(null, { status: 201 });
      }),
    );

    const sending = adapter(20).send(DEVICE, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushDeliveryError);
  });

  it("un error de red es una falla del envío", async () => {
    server.use(http.post(ENDPOINT, () => HttpResponse.error()));

    const sending = adapter().send(DEVICE, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushDeliveryError);
  });

  it("no le pide nada a un servicio fuera de la lista", async () => {
    const outside = { ...DEVICE, endpoint: "https://otro-servicio.test/push/celu" };

    const sending = adapter().send(outside, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushEndpointNotAllowedError);
  });

  it("unas claves del dispositivo rotas son una falla del envío", async () => {
    const broken = { ...DEVICE, p256dh: "rota" };

    const sending = adapter().send(broken, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushDeliveryError);
  });

  it("dice si el servicio de un dispositivo está permitido, y sin claves ninguno lo está", () => {
    const configured = adapter();
    const unconfigured = createWebPushAdapter({ getEnv: () => null });

    const answers = [configured.allowsEndpoint(ENDPOINT), configured.allowsEndpoint("https://otro.test/x"), unconfigured.allowsEndpoint(ENDPOINT)];

    expect(answers).toEqual([true, false, false]);
  });

  it("sin claves VAPID no manda nada", async () => {
    const unconfigured = createWebPushAdapter({ getEnv: () => null });

    const sending = unconfigured.send(DEVICE, PAYLOAD);

    await expect(sending).rejects.toBeInstanceOf(PushNotConfiguredError);
    expect(unconfigured.isConfigured()).toBe(false);
    expect(unconfigured.publicKey()).toBeNull();
  });

  it("ningún registro tiene la clave privada, el endpoint ni el secreto del dispositivo", async () => {
    respond(500);

    await adapter().send(DEVICE, PAYLOAD).catch(() => undefined);

    const logged = JSON.stringify(warn.mock.calls);
    expect(warn).toHaveBeenCalled();
    expect(logged).not.toContain(VAPID.privateKey);
    expect(logged).not.toContain(DEVICE.auth);
    expect(logged).not.toContain("celu-de-prueba");
  });
});
