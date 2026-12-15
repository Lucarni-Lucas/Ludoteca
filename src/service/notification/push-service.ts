import type { Locale } from "@/model/account/locale";
import { PushDeviceNotFoundError, PushEndpointNotAllowedError, PushNotConfiguredError } from "@/model/notification/errors";
import type { PushDevice, PushPayload } from "@/model/notification/push";
import { isAppError } from "@/shared/app-error";

/** El envío avisa con este código que el dispositivo ya no existe: se borra (`09` design.md §10). */
export const PUSH_GONE_CODE = "PUSH_SUBSCRIPTION_GONE";

export type PushSender = Readonly<{
  isConfigured(): boolean;
  publicKey(): string | null;
  allowsEndpoint(endpoint: string): boolean;
  send(device: PushDevice, payload: PushPayload): Promise<void>;
}>;

export type PushDevices = Readonly<{
  save(userId: string, device: PushDevice): Promise<void>;
  remove(userId: string, endpoint: string): Promise<boolean>;
  findByEndpoint(userId: string, endpoint: string): Promise<PushDevice | null>;
  countByUser(userId: string): Promise<number>;
}>;

type PushServiceDependencies = Readonly<{
  devices: PushDevices;
  push: PushSender;
  /** La notificación de prueba en el idioma del usuario. */
  testPayload: (locale: Locale) => PushPayload;
}>;

/** Lo que Ajustes › Avisos necesita saber del servidor. */
export type PushStatus = Readonly<{
  /** `null` sin claves VAPID: la pantalla dice que no están configurados. */
  publicKey: string | null;
  /** Cuántos dispositivos del usuario tienen los avisos activados (spec «Ningún dispositivo»). */
  deviceCount: number;
}>;

export type PushService = Readonly<{
  getStatus(userId: string): Promise<PushStatus>;
  saveDevice(userId: string, device: PushDevice): Promise<void>;
  removeDevice(userId: string, endpoint: string): Promise<void>;
  /** Solo a ese dispositivo, sin anotar nada (spec «Notificación de prueba»). */
  sendTest(userId: string, endpoint: string, locale: Locale): Promise<void>;
}>;

export function isPushGone(error: unknown): boolean {
  return isAppError(error) && error.code === PUSH_GONE_CODE;
}

export function createPushService({ devices, push, testPayload }: PushServiceDependencies): PushService {
  return {
    async getStatus(userId) {
      return { publicKey: push.publicKey(), deviceCount: await devices.countByUser(userId) };
    },

    async saveDevice(userId, device) {
      if (!push.isConfigured()) {
        throw new PushNotConfiguredError();
      }

      if (!push.allowsEndpoint(device.endpoint)) {
        throw new PushEndpointNotAllowedError();
      }

      await devices.save(userId, device);
    },

    async removeDevice(userId, endpoint) {
      await devices.remove(userId, endpoint);
    },

    async sendTest(userId, endpoint, locale) {
      const device = await devices.findByEndpoint(userId, endpoint);

      if (!device) {
        throw new PushDeviceNotFoundError();
      }

      try {
        await push.send(device, testPayload(locale));
      } catch (error) {
        // El servicio dice que ya no existe: se borra, y el error llega a la pantalla para que lo vuelva a activar.
        if (isPushGone(error)) {
          await devices.remove(userId, endpoint);
        }

        throw error;
      }
    },
  };
}
