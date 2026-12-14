import { timingSafeEqual } from "node:crypto";

/** Comparación en tiempo constante: el tiempo de respuesta no dice cuántos caracteres coinciden. */
export function sameSecret(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Vercel manda `Authorization: Bearer <CRON_SECRET>` a cada cron (`05` design.md §15). */
export function isCronAuthorized(authorization: string | null, secret: string): boolean {
  return sameSecret(authorization ?? "", `Bearer ${secret}`);
}
