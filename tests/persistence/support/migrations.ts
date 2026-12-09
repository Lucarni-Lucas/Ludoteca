import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const SUPABASE_ROLES = ["supabase_auth_admin", "anon", "authenticated"];

export const MIGRATIONS = path.resolve("drizzle");

/** Una copia de `drizzle/` con el journal cortado: así se aplica la base tal como estaba antes de una migración. */
export function migrationsUpTo(tag: string): string {
  const folder = mkdtempSync(path.join(tmpdir(), "ludoteca-migraciones-"));
  cpSync(MIGRATIONS, folder, { recursive: true });
  const journalPath = path.join(folder, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as { entries: { tag: string }[] };
  const last = journal.entries.findIndex((entry) => entry.tag === tag);
  writeFileSync(journalPath, JSON.stringify({ ...journal, entries: journal.entries.slice(0, last + 1) }));
  return folder;
}

/** Un Postgres en memoria con los roles de Supabase y las migraciones de `folder`. */
export async function createMigratedClient(folder: string): Promise<PGlite> {
  const client = new PGlite();
  await client.exec(SUPABASE_ROLES.map((role) => `create role ${role} nologin;`).join("\n"));
  await migrate(drizzle({ client }), { migrationsFolder: folder });
  return client;
}

export async function applyAllMigrations(client: PGlite): Promise<void> {
  await migrate(drizzle({ client }), { migrationsFolder: MIGRATIONS });
}
