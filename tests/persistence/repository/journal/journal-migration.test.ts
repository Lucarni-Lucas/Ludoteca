import { rmSync } from "node:fs";

import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { applyAllMigrations, createMigratedClient, migrationsUpTo } from "../../support/migrations";
import { USER_A } from "../users";

// La última migración antes del diario, los estados propios, los motivos, la reseña y las etiquetas (07 design.md §3).
const LAST_BEFORE = "0018_add_duplicates_alternative_names_price_seen";

type Row = Record<string, unknown>;

async function rows(client: PGlite, query: string, params: unknown[] = []): Promise<Row[]> {
  return (await client.query<Row>(query, params)).rows;
}

describe("migración del diario, los estados propios, los motivos, la reseña y las etiquetas", () => {
  let client: PGlite;
  let before: string;
  let libraryGameId: string;
  let backlogId: string;
  let playingId: string;

  beforeAll(async () => {
    before = migrationsUpTo(LAST_BEFORE);
    client = await createMigratedClient(before);

    const [backlog] = await rows(
      client,
      `insert into "status" ("user_id", "status_group", "name", "color", "position", "system_key")
       values ($1, 'not_started', 'Backlog', 'gray', 2, 'backlog') returning "id"`,
      [USER_A],
    );
    const [playing] = await rows(
      client,
      `insert into "status" ("user_id", "status_group", "name", "color", "position", "system_key")
       values ($1, 'in_progress', 'Jugando', 'lime', 1, 'playing') returning "id"`,
      [USER_A],
    );
    backlogId = String(backlog.id);
    playingId = String(playing.id);
    const [catalog] = await rows(
      client,
      `insert into "catalog_game" ("igdb_id", "source", "title") values (1942, 'igdb', 'Hades') returning "id"`,
    );
    const [game] = await rows(
      client,
      `insert into "library_game" ("user_id", "catalog_game_id", "status_id", "status_since")
       values ($1, $2, $3, '2026-11-06') returning "id"`,
      [USER_A, catalog.id, playingId],
    );
    libraryGameId = String(game.id);
    await rows(
      client,
      `insert into "journal_entry" ("user_id", "library_game_id", "kind", "occurred_on", "from_status_id", "to_status_id")
       values ($1, $2, 'status_change', '2026-11-06', $3, $4)`,
      [USER_A, libraryGameId, backlogId, playingId],
    );
    await rows(client, `insert into "user_settings" ("user_id", "locale") values ($1, 'es')`, [USER_A]);

    await applyAllMigrations(client);
  });

  afterAll(async () => {
    await client.close();
    rmSync(before, { recursive: true, force: true });
  });

  it("un cambio de estado que ya estaba sigue con sus dos estados", async () => {
    const [entry] = await rows(
      client,
      `select "kind", "from_status_id", "to_status_id", "note", "duration_minutes", "played_minutes"
       from "journal_entry" where "library_game_id" = $1`,
      [libraryGameId],
    );

    expect(entry).toEqual({
      kind: "status_change",
      from_status_id: backlogId,
      to_status_id: playingId,
      note: null,
      duration_minutes: null,
      played_minutes: null,
    });
  });

  it("un estado que ya estaba queda activo y sin borrar", async () => {
    const statuses = await rows(client, `select "active", "removed_at" from "status" where "user_id" = $1`, [USER_A]);

    expect(statuses).toEqual([
      { active: true, removed_at: null },
      { active: true, removed_at: null },
    ]);
  });

  it("un juego que ya estaba queda sin reseña ni etiquetas", async () => {
    const [game] = await rows(client, `select "review", "tags" from "library_game" where "id" = $1`, [libraryGameId]);

    expect(game).toEqual({ review: null, tags: null });
  });

  it("los ajustes que ya estaban quedan con la etiqueta del puntaje apagada", async () => {
    const [settings] = await rows(client, `select "locale", "show_score_label" from "user_settings" where "user_id" = $1`, [
      USER_A,
    ]);

    expect(settings).toEqual({ locale: "es", show_score_label: false });
  });

  it("acepta una entrada anotada, sin estados", async () => {
    const [entry] = await rows(
      client,
      `insert into "journal_entry" ("user_id", "library_game_id", "kind", "occurred_on", "duration_minutes", "note")
       values ($1, $2, 'log', '2026-11-07', 45, 'Arranqué') returning "kind", "from_status_id", "to_status_id"`,
      [USER_A, libraryGameId],
    );

    expect(entry).toEqual({ kind: "log", from_status_id: null, to_status_id: null });
  });

  it("borrar una entrada del diario borra sus motivos", async () => {
    const [reason] = await rows(
      client,
      `insert into "reason" ("user_id", "name", "position", "system_key") values ($1, 'Me aburrió', 1, 'bored') returning "id"`,
      [USER_A],
    );
    const [entry] = await rows(
      client,
      `insert into "journal_entry" ("user_id", "library_game_id", "kind", "occurred_on", "from_status_id", "to_status_id")
       values ($1, $2, 'status_change', '2026-11-08', $3, $4) returning "id"`,
      [USER_A, libraryGameId, playingId, backlogId],
    );
    await rows(client, `insert into "journal_entry_reason" ("user_id", "journal_entry_id", "reason_id") values ($1, $2, $3)`, [
      USER_A,
      entry.id,
      reason.id,
    ]);

    await rows(client, `delete from "journal_entry" where "id" = $1`, [entry.id]);

    const left = await rows(client, `select "id" from "journal_entry_reason" where "journal_entry_id" = $1`, [entry.id]);
    expect(left).toHaveLength(0);
  });
});
