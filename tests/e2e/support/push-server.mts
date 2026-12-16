// Reemplaza a los servicios de notificaciones de los navegadores en los e2e (`09` design.md §14): recibe los avisos
// que manda la app y cuenta cuántos llegaron a cada dispositivo falso. No descifra nada: el texto se prueba en Vitest.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { GONE_PATH, PUSH_PORT, PUSH_URL, PUSHES_PATH } from "./constants.ts";

const HTTP_CREATED = 201;
const HTTP_GONE = 410;
const HTTP_NOT_FOUND = 404;
const PUSH_PREFIX = "/push/";

const received = new Map<string, number>();
const gone = new Set<string>();

function sendJson(response: ServerResponse, body: unknown, status = 200): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

/** El contenido va cifrado: solo importa que llegó, y hay que leerlo para que el pedido termine. */
async function drain(request: IncomingMessage): Promise<number> {
  let bytes = 0;

  for await (const chunk of request) {
    bytes += (chunk as Buffer).length;
  }

  return bytes;
}

async function receive(request: IncomingMessage, response: ServerResponse, id: string): Promise<void> {
  await drain(request);

  if (gone.has(id)) {
    response.writeHead(HTTP_GONE).end();
    return;
  }

  received.set(id, (received.get(id) ?? 0) + 1);
  response.writeHead(HTTP_CREATED).end();
}

createServer((request, response) => {
  const url = new URL(request.url ?? "/", PUSH_URL);

  if (request.method === "POST" && url.pathname.startsWith(PUSH_PREFIX)) {
    void receive(request, response, url.pathname.slice(PUSH_PREFIX.length));
    return;
  }

  if (url.pathname === PUSHES_PATH) {
    sendJson(response, Object.fromEntries(received));
    return;
  }

  if (url.pathname === GONE_PATH) {
    gone.add(url.searchParams.get("id") ?? "");
    sendJson(response, { ok: true });
    return;
  }

  sendJson(response, { message: url.pathname }, HTTP_NOT_FOUND);
}).listen(PUSH_PORT, "127.0.0.1");
