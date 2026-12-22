// Base de los e2e: PGlite con las migraciones reales, expuesto por socket para que la app se conecte sin Docker.
// pglite-socket admite una sola conexión, así que la app entra por un pooler en modo transacción, como Supavisor.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import pg from "pg";

import { createTestDatabase } from "../../persistence/pglite.ts";
import { startStallablePooler } from "../../persistence/support/stallable-pooler.ts";
import {
  ALLOW_ACCOUNT_PATH,
  ALLOWED_ACCOUNT,
  DATABASE_STATUS_PATH,
  DB_CONTROL_PORT,
  DB_INTERNAL_PORT,
  DB_PORT,
  RESUME_DATABASE_PATH,
  SEED_LIBRARY_PATH,
  STALL_DATABASE_PATH,
} from "./constants.ts";
import { userIdFor } from "./user-id.ts";

const HTTP_NO_CONTENT = 204;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR = 500;

const { client } = await createTestDatabase();
await client.query("insert into allowed_email (email) values ($1)", [ALLOWED_ACCOUNT.email]);

const socketServer = new PGLiteSocketServer({ db: client, port: DB_INTERNAL_PORT, host: "127.0.0.1" });
await socketServer.start();
const pooler = await startStallablePooler(DB_INTERNAL_PORT, DB_PORT);

// Las órdenes de los tests entran por el pooler, como la app. pglite-socket le pide turno a PGlite por mensaje,
// no por transacción: una consulta directa a PGlite podía caer dentro de una transacción abierta de la app y
// desaparecer con su rollback, y la cuenta nueva quedaba sin habilitar.
const control = new pg.Client({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres` });
await control.connect();

function reply(response: ServerResponse, status: number, body = ""): void {
  response.writeHead(status, body ? { "content-type": "application/json" } : {});
  response.end(body);
}

/** Cada test nuevo usa una cuenta propia. Va por el pooler, que no la mezcla con una transacción de la app. */
function allowAccount(url: URL, response: ServerResponse): void {
  const email = url.searchParams.get("email") ?? "";

  if (email === "") {
    reply(response, HTTP_NOT_FOUND);
    return;
  }

  control
    .query("insert into allowed_email (email) values ($1) on conflict do nothing", [email])
    .then(() => reply(response, HTTP_NO_CONTENT))
    .catch((error: unknown) => reply(response, HTTP_SERVER_ERROR, JSON.stringify({ error: String(error) })));
}

// Juegos a mano en Backlog, de una vez: los escenarios con cientos de juegos no los cargan de a uno por la pantalla.
// La cuenta ya tiene que haber entrado una vez, para que existan sus estados.
const SEED_LIBRARY_SQL = `
  with catalog as (
    insert into catalog_game (source, owner_id, title)
    select 'manual', $1::uuid, 'Juego ' || lpad(n::text, 3, '0') from generate_series(1, $2::int) as n
    returning id
  )
  insert into library_game (user_id, catalog_game_id, status_id, status_since)
  select $1::uuid, catalog.id, status.id, current_date
  from catalog, status
  where status.user_id = $1::uuid and status.system_key = 'backlog'`;

// Estados propios de un grupo: «Motivo propio 01», «Motivo propio 02»…
const SEED_OWN_STATUSES_SQL = `
  insert into status (user_id, status_group, name, color, position)
  select $1::uuid, $2::status_group, $3 || ' propio ' || lpad(n::text, 2, '0'), $4, 100 + n
  from generate_series(1, $5::int) as n`;

// Reparte los juegos de la cuenta en esos estados, de a uno por vuelta.
const SPREAD_LIBRARY_SQL = `
  with own as (
    select id, row_number() over (order by status_group, position) as n, count(*) over () as total
    from status where user_id = $1::uuid and system_key is null
  ), game as (
    select id, row_number() over (order by id) as n from library_game where user_id = $1::uuid
  )
  update library_game set status_id = own.id
  from own, game
  where library_game.id = game.id and own.n = 1 + game.n % own.total`;

type OwnStatuses = Readonly<{ dropped: number; finished: number }>;

async function insertLibrary(userId: string, count: number, { dropped, finished }: OwnStatuses): Promise<void> {
  await control.query(SEED_LIBRARY_SQL, [userId, count]);

  if (dropped + finished > 0) {
    await control.query(SEED_OWN_STATUSES_SQL, [userId, "dropped", "Motivo", "coral", dropped]);
    await control.query(SEED_OWN_STATUSES_SQL, [userId, "finished", "Final", "blue", finished]);
    await control.query(SPREAD_LIBRARY_SQL, [userId]);
  }
}

function seedLibrary(url: URL, response: ServerResponse): void {
  const email = url.searchParams.get("email") ?? "";
  const count = Number(url.searchParams.get("count"));
  const ownStatuses = {
    dropped: Number(url.searchParams.get("droppedStatuses") ?? 0),
    finished: Number(url.searchParams.get("finishedStatuses") ?? 0),
  };

  if (email === "" || !Number.isInteger(count) || count < 1) {
    reply(response, HTTP_NOT_FOUND);
    return;
  }

  insertLibrary(userIdFor(email), count, ownStatuses)
    .then(() => reply(response, HTTP_NO_CONTENT))
    .catch((error: unknown) => reply(response, HTTP_SERVER_ERROR, JSON.stringify({ error: String(error) })));
}

function route(request: IncomingMessage, response: ServerResponse): void {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");

  switch (url.pathname) {
    case ALLOW_ACCOUNT_PATH:
      return allowAccount(url, response);
    case SEED_LIBRARY_PATH:
      return seedLibrary(url, response);
    case STALL_DATABASE_PATH:
      pooler.stall();
      return reply(response, HTTP_NO_CONTENT);
    case RESUME_DATABASE_PATH:
      pooler.resume();
      return reply(response, HTTP_NO_CONTENT);
    case DATABASE_STATUS_PATH:
      return reply(response, 200, JSON.stringify({ frozenConnections: pooler.frozenConnections() }));
    default:
      return reply(response, HTTP_NOT_FOUND);
  }
}

createServer(route).listen(DB_CONTROL_PORT, "127.0.0.1");
