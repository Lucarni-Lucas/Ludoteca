import { rmSync } from "node:fs";

import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { applyAllMigrations, createMigratedClient, migrationsUpTo } from "../../support/migrations";
import { USER_A } from "../users";

// La última migración antes de los duplicados, los nombres alternativos y «Dónde comprarlo» (06 design.md §4).
const LAST_BEFORE = "0017_backfill_steam_initial_load";

type Row = Record<string, unknown>;

async function rows(client: PGlite, query: string, params: unknown[] = []): Promise<Row[]> {
  return (await client.query<Row>(query, params)).rows;
}

describe("migración de duplicados, nombres alternativos y dónde comprarlo", () => {
  let client: PGlite;
  let before: string;
  let libraryGameId: string;

  beforeAll(async () => {
    before = migrationsUpTo(LAST_BEFORE);
    client = await createMigratedClient(before);

    const [status] = await rows(
      client,
      `insert into "status" ("user_id", "status_group", "name", "color", "position", "system_key")
       values ($1, 'not_started', 'Backlog', 'gray', 1, 'backlog') returning "id"`,
      [USER_A],
    );
    const [catalog] = await rows(
      client,
      `insert into "catalog_game" ("igdb_id", "source", "title") values (1020, 'igdb', 'Grand Theft Auto V') returning "id"`,
    );
    const [game] = await rows(
      client,
      `insert into "library_game" ("user_id", "catalog_game_id", "status_id", "status_since")
       values ($1, $2, $3, '2026-11-06') returning "id"`,
      [USER_A, catalog.id, status.id],
    );
    libraryGameId = String(game.id);

    await applyAllMigrations(client);
  });

  afterAll(async () => {
    await client.close();
    rmSync(before, { recursive: true, force: true });
  });

  it("deja prendido «Avisar si está repetido» en un juego que ya estaba", async () => {
    const [game] = await rows(client, `select "warn_duplicate" from "library_game" where "id" = $1`, [libraryGameId]);

    expect(game.warn_duplicate).toBe(true);
  });

  it("deja sin nombres alternativos un juego del catálogo que ya estaba, para pedírselos a IGDB", async () => {
    const [catalog] = await rows(client, `select "alternative_names" from "catalog_game" where "igdb_id" = 1020`);

    expect(catalog.alternative_names).toBeNull();
  });

  it("borra lo anotado de un juego al quitarlo de la biblioteca", async () => {
    const [steam] = await rows(client, `select "id" from "store" where "slug" = 'steam' and "user_id" is null`);
    await rows(
      client,
      `insert into "price_seen" ("user_id", "library_game_id", "store_id", "seen_on") values ($1, $2, $3, '2026-11-06')`,
      [USER_A, libraryGameId, steam.id],
    );

    await rows(client, `delete from "library_game" where "id" = $1`, [libraryGameId]);

    const left = await rows(client, `select "id" from "price_seen" where "library_game_id" = $1`, [libraryGameId]);
    expect(left).toHaveLength(0);
  });
});
