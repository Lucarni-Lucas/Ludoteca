import type { PushPermission } from "@/model/device/push-option";
import type { PushDevice } from "@/model/notification/push";

// Si el service worker no está listo en este tiempo, no lo va a estar: mejor decirlo que dejar el botón trabado.
const READY_TIMEOUT_MS = 10_000;

/** Lo que hace falta del navegador para los avisos; se inyecta para probar sin un navegador de verdad. */
export type BrowserPushEnvironment = Readonly<{
  notification:
    | Readonly<{ permission: NotificationPermission; requestPermission(): Promise<NotificationPermission> }>
    | undefined;
  /** El service worker de `08`, cuando está listo. */
  ready: (() => Promise<ServiceWorkerRegistration>) | undefined;
  hasPushManager: boolean;
}>;

export function browserPushEnvironment(): BrowserPushEnvironment {
  if (typeof window === "undefined") {
    return { notification: undefined, ready: undefined, hasPushManager: false };
  }

  const container = navigator.serviceWorker as ServiceWorkerContainer | undefined;

  return {
    notification: "Notification" in window ? window.Notification : undefined,
    ready: container ? () => container.ready : undefined,
    hasPushManager: "PushManager" in window,
  };
}

/** Las claves VAPID viajan en base64url; el navegador quiere los bytes. */
function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64Url.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toDevice(subscription: PushSubscription): PushDevice {
  const { endpoint, keys } = subscription.toJSON();
  return { endpoint: endpoint ?? subscription.endpoint, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" };
}

export type PushDeviceAccess = Readonly<{
  supported: boolean;
  permission(): PushPermission;
  /** Pide permiso: el navegador muestra su pregunta. Solo se llama al tocar «Recibir avisos en este dispositivo». */
  requestPermission(): Promise<PushPermission>;
  /** La suscripción que ya tiene este navegador, si tiene. */
  current(): Promise<PushDevice | null>;
  subscribe(publicKey: string): Promise<PushDevice>;
  /** Devuelve el endpoint que tenía, para quitarlo también del servidor. */
  unsubscribe(): Promise<string | null>;
}>;

export class PushDeviceUnavailableError extends Error {
  constructor() {
    super("El service worker no está listo para recibir avisos");
    this.name = "PushDeviceUnavailableError";
  }
}

export function createPushDeviceAccess(
  environment: BrowserPushEnvironment = browserPushEnvironment(),
  readyTimeoutMs = READY_TIMEOUT_MS,
): PushDeviceAccess {
  const { notification, ready } = environment;
  const supported = notification !== undefined && ready !== undefined && environment.hasPushManager;

  async function registration(): Promise<ServiceWorkerRegistration> {
    if (!ready) {
      throw new PushDeviceUnavailableError();
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new PushDeviceUnavailableError()), readyTimeoutMs);
    });

    try {
      return await Promise.race([ready(), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    supported,

    permission() {
      return notification?.permission ?? "default";
    },

    async requestPermission() {
      return notification ? notification.requestPermission() : "denied";
    },

    async current() {
      if (!supported) {
        return null;
      }

      const subscription = await (await registration()).pushManager.getSubscription();
      return subscription ? toDevice(subscription) : null;
    },

    async subscribe(publicKey) {
      const subscription = await (await registration()).pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(publicKey),
      });
      return toDevice(subscription);
    },

    async unsubscribe() {
      const subscription = await (await registration()).pushManager.getSubscription();

      if (!subscription) {
        return null;
      }

      await subscription.unsubscribe();
      return subscription.endpoint;
    },
  };
}
