import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { USER_A, USER_B } from "../users";

// La última migración antes de completar la carga inicial (design.md §4).
const LAST_BEFORE = "0016_add_steam_sync_columns";
const SUPABASE_ROLES = ["supabase_auth_admin", "anon", "authenticated"];
const MIGRATIONS = path.resolve("drizzle");
const USER_C = "00000000-0000-4000-8000-00000000000c";

type Row = Record<string, unknown>;

/** Una copia de `drizzle/` con el journal cortado: así se aplica la base tal como estaba antes. */
function migrationsUpTo(tag: string): string {
  const folder = mkdtempSync(path.join(tmpdir(), "ludoteca-migraciones-"));
  cpSync(MIGRATIONS, folder, { recursive: true });
  const journalPath = path.join(folder, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as { entries: { tag: string }[] };
  const last = journal.entries.findIndex((entry) => entry.tag === tag);
  writeFileSync(journalPath, JSON.stringify({ ...journal, entries: journal.entries.slice(0, last + 1) }));
  return folder;
}

async function rows(client: PGlite, query: string, params: unknown[] = []): Promise<Row[]> {
  return (await client.query<Row>(query, params)).rows;
}

async function connect(client: PGlite, userId: string, storeSlug: string): Promise<void> {
  await client.query(
    `insert into "store_connection" ("user_id", "store_id", "account_id", "updated_at")
     select $1, "id", '76561197960287930', '2026-11-20T12:00:00Z' from "store" where "slug" = $2 and "user_id" is null`,
    [userId, storeSlug],
  );
}

async function insertItem(client: PGlite, userId: string, source: string, confirmed: boolean): Promise<void> {
  await client.query(
    `insert into "import_item" ("user_id", "source", "source_key", "title", "alt_titles", "ign_statuses", "candidates", "confirmed_at")
     values ($1, $2, '1145360', '', '{}', '{}', '[]', $3)`,
    [userId, source, confirmed ? "2026-11-20T12:00:00Z" : null],
  );
}

describe("carga inicial de las cuentas ya importadas", () => {
  let client: PGlite;
  let before: string;

  beforeAll(async () => {
    client = new PGlite();
    await client.exec(SUPABASE_ROLES.map((role) => `create role ${role} nologin;`).join("\n"));
    before = migrationsUpTo(LAST_BEFORE);
    await migrate(drizzle({ client }), { migrationsFolder: before });

    // A importó su cuenta de Steam; B la conectó pero no confirmó nada; C confirmó solo IGN.
    await connect(client, USER_A, "steam");
    await insertItem(client, USER_A, "steam", true);
    await connect(client, USER_B, "steam");
    await insertItem(client, USER_B, "steam", false);
    await connect(client, USER_C, "steam");
    await insertItem(client, USER_C, "ign", true);

    await migrate(drizzle({ client }), { migrationsFolder: MIGRATIONS });
  });

  afterAll(async () => {
    await client.close();
    rmSync(before, { recursive: true, force: true });
  });

  async function initialLoadOf(userId: string): Promise<string | null> {
    const [row] = await rows(client, `select "initial_load_at" from "store_connection" where "user_id" = $1`, [userId]);
    return row.initial_load_at === null ? null : new Date(String(row.initial_load_at)).toISOString();
  }

  it("marca la carga inicial con la fecha de la conexión cuando hay filas de Steam confirmadas", async () => {
    const initialLoad = await initialLoadOf(USER_A);

    expect(initialLoad).toBe("2026-11-20T12:00:00.000Z");
  });

  it("deja vacía la carga inicial de una cuenta con filas de Steam sin confirmar", async () => {
    const initialLoad = await initialLoadOf(USER_B);

    expect(initialLoad).toBeNull();
  });

  it("deja vacía la carga inicial cuando lo confirmado es de otra fuente", async () => {
    const initialLoad = await initialLoadOf(USER_C);

    expect(initialLoad).toBeNull();
  });
});
