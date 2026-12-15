import { describe, expect, it, vi } from "vitest";

import {
  type BrowserPushEnvironment,
  createPushDeviceAccess,
  PushDeviceUnavailableError,
  PushKeyRejectedError,
  PushServiceFailedError,
} from "@/device/push-device";

const ENDPOINT = "https://fcm.googleapis.com/fcm/send/celu";
// Una clave pública VAPID de prueba, en base64url como la da web-push.
const PUBLIC_KEY = "BMnkuAgvrjx84FDFa6W73lh0EJrC983bJwoTBzfB-h_64n_k-9qodgtgwZcJTW2eEvcWI998PVd6WvydcGOy2Gc";

function subscription() {
  return {
    endpoint: ENDPOINT,
    toJSON: () => ({ endpoint: ENDPOINT, keys: { p256dh: "clave", auth: "secreto" } }),
    unsubscribe: vi.fn(async () => true),
  };
}

function environment(overrides: Partial<BrowserPushEnvironment> = {}, existing: ReturnType<typeof subscription> | null = null) {
  const pushManager = {
    getSubscription: vi.fn(async () => existing),
    subscribe: vi.fn(async (_options: PushSubscriptionOptionsInit) => subscription()),
  };
  const env: BrowserPushEnvironment = {
    notification: { permission: "default", requestPermission: vi.fn(async () => "granted" as const) },
    ready: async () => ({ pushManager }) as unknown as ServiceWorkerRegistration,
    hasPushManager: true,
    ...overrides,
  };
  return { env, pushManager };
}

describe("createPushDeviceAccess", () => {
  it("se suscribe con la clave pública en bytes y devuelve el dispositivo", async () => {
    const { env, pushManager } = environment();
    const access = createPushDeviceAccess(env);

    const device = await access.subscribe(PUBLIC_KEY);

    expect(device).toEqual({ endpoint: ENDPOINT, p256dh: "clave", auth: "secreto" });
    const options = pushManager.subscribe.mock.calls[0][0];
    expect(options.userVisibleOnly).toBe(true);
    expect((options.applicationServerKey as Uint8Array).byteLength).toBe(65);
  });

  it("se desuscribe y devuelve el endpoint que tenía", async () => {
    const existing = subscription();
    const { env } = environment({}, existing);
    const access = createPushDeviceAccess(env);

    const endpoint = await access.unsubscribe();

    expect(endpoint).toBe(ENDPOINT);
    expect(existing.unsubscribe).toHaveBeenCalled();
  });

  it("sin PushManager no está soportado y no busca suscripciones", async () => {
    const { env } = environment({ hasPushManager: false });
    const access = createPushDeviceAccess(env);

    const current = await access.current();

    expect(access.supported).toBe(false);
    expect(current).toBeNull();
  });

  it("si el service worker no está listo a tiempo, avisa en vez de quedarse esperando", async () => {
    const { env } = environment({ ready: () => new Promise<ServiceWorkerRegistration>(() => undefined) });
    const access = createPushDeviceAccess(env, 10);

    const subscribing = access.subscribe(PUBLIC_KEY);

    await expect(subscribing).rejects.toBeInstanceOf(PushDeviceUnavailableError);
  });

  it("si el navegador rechaza la clave pública, lo dice con su nombre y el motivo del navegador", async () => {
    const { env, pushManager } = environment();
    pushManager.subscribe.mockRejectedValueOnce(new DOMException("The provided applicationServerKey is not valid.", "InvalidAccessError"));
    const access = createPushDeviceAccess(env);

    const subscribing = access.subscribe(PUBLIC_KEY);

    await expect(subscribing).rejects.toBeInstanceOf(PushKeyRejectedError);
    await expect(subscribing).rejects.toThrow(/InvalidAccessError: The provided applicationServerKey is not valid/);
  });

  it("una clave con comillas no llega al navegador: la rechaza al pasarla a bytes", async () => {
    const { env, pushManager } = environment();
    const access = createPushDeviceAccess(env);

    const subscribing = access.subscribe(`"${PUBLIC_KEY}"`);

    await expect(subscribing).rejects.toBeInstanceOf(PushKeyRejectedError);
    await expect(subscribing).rejects.toThrow(/InvalidCharacterError/);
    expect(pushManager.subscribe).not.toHaveBeenCalled();
  });

  it("si falla el servicio de notificaciones del navegador, lo distingue de la clave", async () => {
    const { env, pushManager } = environment();
    pushManager.subscribe.mockRejectedValueOnce(new DOMException("Registration failed - push service error", "AbortError"));
    const access = createPushDeviceAccess(env);

    const subscribing = access.subscribe(PUBLIC_KEY);

    await expect(subscribing).rejects.toBeInstanceOf(PushServiceFailedError);
    await expect(subscribing).rejects.toThrow(/AbortError: Registration failed - push service error/);
  });

  it("cualquier otra falla al suscribirse pasa como vino", async () => {
    const { env, pushManager } = environment();
    const refused = new DOMException("Registration failed - permission denied", "NotAllowedError");
    pushManager.subscribe.mockRejectedValueOnce(refused);
    const access = createPushDeviceAccess(env);

    const subscribing = access.subscribe(PUBLIC_KEY);

    await expect(subscribing).rejects.toBe(refused);
  });
});
