// Reemplaza al endpoint público de los gratis de Epic en los e2e, con la forma de la respuesta real (`09` design.md §14).
// Arranca sin gratis: cada test elige qué está gratis con EPIC_FREE_GAMES_PATH.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { EPIC_FREE_GAMES_PATH, EPIC_PORT, EPIC_URL } from "./constants.ts";

const HTTP_NOT_FOUND = 404;

let elements: unknown[] = [];

function sendJson(response: ServerResponse, body: unknown, status = 200): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

async function readBody(request: IncomingMessage): Promise<string> {
  let body = "";

  for await (const chunk of request) {
    body += String(chunk);
  }

  return body;
}

/** `{ "elements": [...] }` con la forma de `data.Catalog.searchStore.elements`. */
async function setFreeGames(request: IncomingMessage, response: ServerResponse): Promise<void> {
  elements = (JSON.parse(await readBody(request)) as { elements: unknown[] }).elements;
  sendJson(response, { ok: true });
}

createServer((request, response) => {
  const url = new URL(request.url ?? "/", EPIC_URL);

  if (url.pathname === EPIC_FREE_GAMES_PATH) {
    void setFreeGames(request, response);
    return;
  }

  if (url.pathname === "/freeGamesPromotions") {
    sendJson(response, { data: { Catalog: { searchStore: { elements, paging: { count: 1000, total: elements.length } } } } });
    return;
  }

  sendJson(response, { message: url.pathname }, HTTP_NOT_FOUND);
}).listen(EPIC_PORT, "127.0.0.1");
