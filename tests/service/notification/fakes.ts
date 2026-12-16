import { vi } from "vitest";

import { PushDeliveryError, PushSubscriptionGoneError } from "@/adapter/web-push/errors";
import type { PushDevice, PushPayload } from "@/model/notification/push";

export const CELU: PushDevice = { endpoint: "https://fcm.googleapis.com/fcm/send/celu", p256dh: "clave-celu", auth: "secreto-celu" };
export const PC: PushDevice = { endpoint: "https://updates.push.services.mozilla.com/wpush/v2/pc", p256dh: "clave-pc", auth: "secreto-pc" };

/** Dispositivos en memoria, por usuario. */
export function createFakeDevices(initial: readonly (readonly [string, PushDevice])[] = []) {
  let rows = [...initial];

  return {
    rows: () => rows,
    save: vi.fn(async (userId: string, device: PushDevice) => {
      rows = [...rows.filter(([owner, saved]) => owner !== userId || saved.endpoint !== device.endpoint), [userId, device]];
    }),
    remove: vi.fn(async (userId: string, endpoint: string) => {
      const before = rows.length;
      rows = rows.filter(([owner, saved]) => owner !== userId || saved.endpoint !== endpoint);
      return rows.length < before;
    }),
    findByEndpoint: vi.fn(async (userId: string, endpoint: string) => rows.find(([owner, saved]) => owner === userId && saved.endpoint === endpoint)?.[1] ?? null),
    countByUser: vi.fn(async (userId: string) => rows.filter(([owner]) => owner === userId).length),
    listByUser: vi.fn(async (userId: string) => rows.filter(([owner]) => owner === userId).map(([, device]) => device)),
    listUsersWithDevices: vi.fn(async () => [...new Set(rows.map(([owner]) => owner))]),
  };
}

/** Un servicio de notificaciones falso: guarda lo que manda, y responde 410 o falla para los que se le digan. */
export function createFakePush({ gone = [] as readonly string[], failing = [] as readonly string[], configured = true } = {}) {
  const sent: (readonly [string, PushPayload])[] = [];

  return {
    sent,
    isConfigured: () => configured,
    publicKey: () => (configured ? "clave-publica" : null),
    allowsEndpoint: (endpoint: string) => configured && !endpoint.includes("desconocido"),
    send: vi.fn(async (device: PushDevice, payload: PushPayload) => {
      if (gone.includes(device.endpoint)) {
        throw new PushSubscriptionGoneError();
      }

      if (failing.includes(device.endpoint)) {
        throw new PushDeliveryError();
      }

      sent.push([device.endpoint, payload]);
    }),
  };
}
