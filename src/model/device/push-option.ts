/** Qué muestra «Este dispositivo» en Ajustes › Avisos (`09` design.md §10). */
export type PushOption = "notConfigured" | "iosInstall" | "unsupported" | "denied" | "off" | "on";

export type PushPermission = "default" | "granted" | "denied";

export type PushContext = Readonly<{
  /** La app tiene las claves VAPID. */
  configured: boolean;
  /** El navegador tiene service worker y `PushManager`. */
  supported: boolean;
  ios: boolean;
  /** Abierta desde la app instalada. */
  standalone: boolean;
  permission: PushPermission;
  /** Este dispositivo ya está suscripto. */
  subscribed: boolean;
}>;

/** En iPhone, las notificaciones solo funcionan con la app instalada: eso va antes que «no se puede». */
export function pushOption({ configured, supported, ios, standalone, permission, subscribed }: PushContext): PushOption {
  if (!configured) {
    return "notConfigured";
  }

  if (ios && !standalone) {
    return "iosInstall";
  }

  if (!supported) {
    return "unsupported";
  }

  if (permission === "denied") {
    return "denied";
  }

  return subscribed && permission === "granted" ? "on" : "off";
}
