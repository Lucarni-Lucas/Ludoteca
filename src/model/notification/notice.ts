/** Los avisos que salen por notificación: cobro, vencimiento y juego deseado gratis en Epic (`09` design.md §8). */
export const NOTICE_KINDS = ["charge", "expiry", "epic_free"] as const;

export type NoticeKind = (typeof NOTICE_KINDS)[number];

/** La clave de lo ya anotado en `notification_log`: el tipo y la clave del aviso. */
export function sentKey(kind: NoticeKind, key: string): string {
  return `${kind}:${key}`;
}

/** A la hora del cron no hay navegador: quien nunca eligió idioma recibe los avisos en español (`09` design.md §8). */
export const NOTICE_FALLBACK_LOCALE = "es";
