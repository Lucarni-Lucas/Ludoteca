const LOOPBACK_HOSTS: readonly string[] = ["127.0.0.1", "localhost"];

function hostMatches(host: string, allowed: string): boolean {
  return host === allowed || host.endsWith(`.${allowed}`);
}

/**
 * El servidor solo guarda y solo manda a un servicio de notificaciones conocido: si no, cualquiera con sesión podría
 * hacer que mande pedidos a una dirección cualquiera. Tiene que ser `https`, salvo el servidor falso de los e2e, en
 * `127.0.0.1`, que solo vale si está en la lista (`09` design.md §10).
 */
export function isAllowedPushEndpoint(endpoint: string, allowedHosts: readonly string[]): boolean {
  if (!URL.canParse(endpoint)) {
    return false;
  }

  const url = new URL(endpoint);
  const host = url.hostname.toLowerCase();
  const secure = url.protocol === "https:" || (url.protocol === "http:" && LOOPBACK_HOSTS.includes(host));

  return secure && allowedHosts.some((allowed) => hostMatches(host, allowed));
}
