import { generateRequestDetails } from "web-push";

import type { WebPushEnv } from "@/config/env";
import { PushEndpointNotAllowedError, PushNotConfiguredError } from "@/model/notification/errors";
import type { PushDevice, PushPayload } from "@/model/notification/push";
import { isAllowedPushEndpoint } from "@/model/notification/push-endpoint";
import { logger } from "@/shared/logger";

import { PushDeliveryError, PushSubscriptionGoneError } from "./errors";

const DEFAULT_TIMEOUT_MS = 8000;
// Un aviso de hace dos días ya no sirve: el servicio lo descarta si el dispositivo no aparece en un día.
const TIME_TO_LIVE_SECONDS = 24 * 60 * 60;
const GONE_STATUSES: readonly number[] = [404, 410];

export type WebPushAdapter = Readonly<{
  isConfigured(): boolean;
  /** La clave pública, para que el navegador se suscriba; `null` sin claves. */
  publicKey(): string | null;
  /** El servicio de ese dispositivo es uno de los permitidos: si no, ni se guarda (`09` design.md §10). */
  allowsEndpoint(endpoint: string): boolean;
  send(device: PushDevice, payload: PushPayload): Promise<void>;
}>;

type WebPushAdapterDependencies = Readonly<{
  /** `null` si faltan las claves VAPID. */
  getEnv: () => WebPushEnv | null;
  timeoutMs?: number;
}>;

type RequestDetails = ReturnType<typeof generateRequestDetails>;

/** Cifra el contenido y firma con VAPID. Una clave mal cargada hace fallar el envío, nunca borra el dispositivo. */
function requestDetails(env: WebPushEnv, device: PushDevice, payload: PushPayload): RequestDetails {
  try {
    return generateRequestDetails(
      { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
      JSON.stringify(payload),
      {
        vapidDetails: {
          subject: env.VAPID_SUBJECT,
          publicKey: env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
        },
        TTL: TIME_TO_LIVE_SECONDS,
        contentEncoding: "aes128gcm",
      },
    );
  } catch (error) {
    logger.warn("No se pudo preparar una notificación", { errorName: error instanceof Error ? error.name : "desconocido" });
    throw new PushDeliveryError();
  }
}

/**
 * Llega a los servicios de notificaciones de los navegadores. El pedido lo hace `fetch`, con tiempo máximo, y nunca
 * se registran el `endpoint`, las claves del dispositivo ni la clave privada.
 */
export function createWebPushAdapter({ getEnv, timeoutMs = DEFAULT_TIMEOUT_MS }: WebPushAdapterDependencies): WebPushAdapter {
  function readEnv(): WebPushEnv {
    const env = getEnv();

    if (!env) {
      throw new PushNotConfiguredError();
    }

    return env;
  }

  async function post(details: RequestDetails): Promise<Response> {
    try {
      return await fetch(details.endpoint, {
        method: details.method,
        headers: details.headers,
        body: details.body ? new Uint8Array(details.body) : null,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      logger.warn("Falló el envío de una notificación", { errorName: error instanceof Error ? error.name : "desconocido" });
      throw new PushDeliveryError();
    }
  }

  return {
    isConfigured() {
      return getEnv() !== null;
    },

    publicKey() {
      return getEnv()?.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null;
    },

    allowsEndpoint(endpoint) {
      const env = getEnv();
      return env !== null && isAllowedPushEndpoint(endpoint, env.WEB_PUSH_ALLOWED_HOSTS);
    },

    async send(device, payload) {
      const env = readEnv();

      if (!isAllowedPushEndpoint(device.endpoint, env.WEB_PUSH_ALLOWED_HOSTS)) {
        throw new PushEndpointNotAllowedError();
      }

      const response = await post(requestDetails(env, device, payload));

      if (GONE_STATUSES.includes(response.status)) {
        throw new PushSubscriptionGoneError();
      }

      if (!response.ok) {
        logger.warn("El servicio de notificaciones respondió con error", { status: response.status });
        throw new PushDeliveryError();
      }
    },
  };
}
