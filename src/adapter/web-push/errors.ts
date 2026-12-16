import { AppError } from "@/shared/app-error";

/** El servicio de notificaciones dice que ese dispositivo ya no existe (404 o 410): se borra (`09` design.md §10). */
export class PushSubscriptionGoneError extends AppError {
  readonly code = "PUSH_SUBSCRIPTION_GONE";

  constructor() {
    super("Este dispositivo ya no recibe avisos. Volvé a activarlos.");
  }
}

/** Cualquier otra falla del envío: claves que no coinciden, límite de pedidos, el servicio caído o tiempo agotado. */
export class PushDeliveryError extends AppError {
  readonly code = "PUSH_DELIVERY_FAILED";

  constructor() {
    super("No pudimos mandar la notificación. Probá de nuevo.");
  }
}
