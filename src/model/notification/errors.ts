import { AppError } from "@/shared/app-error";

/** Un dispositivo que quiere recibir avisos en un servicio que no es el de un navegador conocido (`09` design.md §10). */
export class PushEndpointNotAllowedError extends AppError {
  readonly code = "PUSH_ENDPOINT_NOT_ALLOWED";

  constructor() {
    super("Este navegador usa un servicio de notificaciones que Ludoteca no conoce.");
  }
}

/** Mandar la de prueba a un dispositivo que no tiene los avisos activados. */
export class PushDeviceNotFoundError extends AppError {
  readonly code = "PUSH_DEVICE_NOT_FOUND";

  constructor() {
    super("Este dispositivo no tiene los avisos activados.");
  }
}

/** Sin las claves VAPID no se puede mandar nada, ni la de prueba. */
export class PushNotConfiguredError extends AppError {
  readonly code = "PUSH_NOT_CONFIGURED";

  constructor() {
    super("Los avisos todavía no están configurados en esta app.");
  }
}
