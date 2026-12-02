import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createImportRepository, type ImportRepository } from "@/persistence/repository/import/import-repository";
import { importEntry } from "@/persistence/sql/import/import-entry";
import { importItem } from "@/persistence/sql/import/import-item";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { matchedGame, newItem } from "./import-fixtures";

describe("discardOpenSource", () => {
  let database: TestDatabase;
  let imports: ImportRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    imports = createImportRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function matchAll(userId: string, games: Readonly<Record<string, number>>): Promise<void> {
    const pending = await imports.listPendingItems(userId, 100);
    await imports.saveMatches(
      userId,
      pending.map((item) => ({ itemId: item.id, kind: "matched" as const, game: matchedGame(games[item.sourceKey], item.title) })),
    );
  }

  async function sourcesOf(userId: string) {
    const review = await imports.listOpenReview(userId);
    return review.entries.map((entry) => entry.items.map((item) => `${item.source}:${item.sourceKey}`).toSorted());
  }

  it("deja con su fila de IGN un juego a revisar que también tenía la de Steam, y borra el que era solo de Steam", async () => {
    await imports.upsertItems(USER_A, [
      newItem("ign-hades"),
      newItem("1145360", { source: "steam" }),
      newItem("504230", { source: "steam" }),
    ]);
    await matchAll(USER_A, { "ign-hades": 113112, "1145360": 113112, "504230": 26226 });

    await imports.discardOpenSource(USER_A, "steam");

    expect(await sourcesOf(USER_A)).toEqual([["ign:ign-hades"]]);
    const entries = await database.db.select().from(importEntry).where(eq(importEntry.userId, USER_A));
    expect(entries).toHaveLength(1);
  });

  it("no toca las filas confirmadas", async () => {
    await imports.upsertItems(USER_A, [newItem("367520", { source: "steam" })]);
    await database.db.update(importItem).set({ confirmedAt: new Date() }).where(eq(importItem.userId, USER_A));

    await imports.discardOpenSource(USER_A, "steam");

    const items = await database.db.select().from(importItem).where(eq(importItem.userId, USER_A));
    expect(items).toHaveLength(1);
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    await imports.upsertItems(USER_B, [newItem("1145360", { source: "steam" })]);
    await matchAll(USER_B, { "1145360": 113112 });

    await imports.discardOpenSource(USER_A, "steam");

    expect(await sourcesOf(USER_B)).toEqual([["steam:1145360"]]);
  });
});
