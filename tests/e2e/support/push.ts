import { createECDH, randomBytes } from "node:crypto";

import { expect, type Page, request as playwrightRequest } from "@playwright/test";

import { EPIC_FREE_GAMES_PATH, EPIC_URL, GONE_PATH, PUSH_URL, PUSHES_PATH } from "./constants.ts";

type Permission = "default" | "granted" | "denied";

type PushStubOptions = Readonly<{
  /** Lo que contesta el navegador al pedir permiso. */
  answer?: Permission;
  /** Sin `PushManager`, como Safari en iPhone sin la app instalada. */
  withoutPushManager?: boolean;
}>;

let deviceCounter = 0;

/** Un id de dispositivo falso que no se repite entre tests: cada uno cuenta solo lo suyo. */
export function newDeviceId(): string {
  deviceCounter += 1;
  return `dispositivo-${process.pid}-${Date.now()}-${deviceCounter}`;
}

/** Claves de navegador de verdad: el servidor cifra con ellas, y unas inventadas lo harían fallar. */
function browserKeys() {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { p256dh: ecdh.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") };
}

/**
 * Los e2e corren con el service worker bloqueado (`08`): esto reemplaza solo el permiso, `ready` y el `pushManager`,
 * para que la suscripción apunte al servidor falso de notificaciones (`09` design.md §14).
 */
export async function stubPush(page: Page, deviceId: string, { answer = "granted", withoutPushManager = false }: PushStubOptions = {}) {
  await page.addInitScript(
    ({ endpoint, keys, answer: reply, withoutPushManager: noPush }) => {
      const state: { permission: Permission; current: PushSubscription | null } = { permission: "default", current: null };

      function subscription(): PushSubscription {
        const fake = {
          endpoint,
          toJSON: () => ({ endpoint, keys }),
          unsubscribe: async () => {
            state.current = null;
            return true;
          },
        };
        return fake as unknown as PushSubscription;
      }

      const registration = {
        pushManager: {
          getSubscription: async () => state.current,
          subscribe: async () => {
            state.current = subscription();
            return state.current;
          },
        },
      } as unknown as ServiceWorkerRegistration;

      Object.defineProperty(Notification, "permission", { get: () => state.permission, configurable: true });
      Object.defineProperty(Notification, "requestPermission", {
        value: async () => {
          state.permission = reply;
          return reply;
        },
        configurable: true,
      });
      Object.defineProperty(ServiceWorkerContainer.prototype, "ready", { get: () => Promise.resolve(registration), configurable: true });

      if (noPush) {
        Reflect.deleteProperty(window, "PushManager");
      }
    },
    { endpoint: `${PUSH_URL}/push/${deviceId}`, keys: browserKeys(), answer, withoutPushManager },
  );
}

export async function pushesTo(deviceId: string): Promise<number> {
  const context = await playwrightRequest.newContext();
  const response = await context.get(`${PUSH_URL}${PUSHES_PATH}`);
  const counts = (await response.json()) as Record<string, number>;
  await context.dispose();
  return counts[deviceId] ?? 0;
}

/** Que el servicio de notificaciones responda 410 para ese dispositivo, como si ya no existiera. */
export async function makeGone(deviceId: string): Promise<void> {
  const context = await playwrightRequest.newContext();
  expect((await context.post(`${PUSH_URL}${GONE_PATH}?id=${deviceId}`)).ok()).toBe(true);
  await context.dispose();
}

/** Un juego gratis en el Epic falso, de una hora atrás a seis días adelante, con la forma de la respuesta real. */
export async function setEpicFreeGame(title: string): Promise<void> {
  const hour = 60 * 60 * 1000;
  const startDate = new Date(Date.now() - hour).toISOString();
  const endDate = new Date(Date.now() + 6 * 24 * hour).toISOString();
  const slug = title.toLowerCase().replaceAll(" ", "-");
  const element = {
    title,
    id: `oferta-${slug}`,
    namespace: `catalogo-${slug}`,
    offerType: "BASE_GAME",
    productSlug: slug,
    items: [{ id: `item-${slug}`, namespace: `catalogo-${slug}` }],
    keyImages: [],
    offerMappings: [{ pageSlug: slug, pageType: "productHome" }],
    catalogNs: { mappings: [{ pageSlug: slug, pageType: "productHome" }] },
    promotions: {
      promotionalOffers: [{ promotionalOffers: [{ startDate, endDate, discountSetting: { discountType: "PERCENTAGE", discountPercentage: 0 } }] }],
      upcomingPromotionalOffers: [],
    },
  };
  const context = await playwrightRequest.newContext();
  expect((await context.post(`${EPIC_URL}${EPIC_FREE_GAMES_PATH}`, { data: { elements: [element] } })).ok()).toBe(true);
  await context.dispose();
}
