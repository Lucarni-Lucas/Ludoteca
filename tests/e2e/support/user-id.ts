import { createHash } from "node:crypto";

/** El id de usuario que el servidor falso de Auth le da a cada mail: siempre el mismo para el mismo mail. */
export function userIdFor(email: string): string {
  const hex = createHash("sha256").update(email).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
