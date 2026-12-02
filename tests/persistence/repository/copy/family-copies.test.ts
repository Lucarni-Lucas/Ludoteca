import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { markCopyLost } from "@/model/copy/copy";
import { planFamilyExit } from "@/model/copy/family";
import type { CopyKind } from "@/model/copy/copy";
import type { Status } from "@/model/status/status";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses, steamOf } from "../game/game-fixtures";
import { MISSING_ID, USER_A, USER_B } from "../users";

const TODAY = "2026-11-30";

describe("las copias de la familia de Steam", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statusesA: readonly Status[];
  let steamId: string;

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statusesA = await seedStatuses(repositories, USER_A);
    steamId = (await steamOf(repositories, USER_A)).id;
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function addWithCopy(
    userId: string,
    statuses: readonly Status[],
    igdbId: number,
    title: string,
    kind: CopyKind,
    storeId = steamId,
  ): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(igdbId, title), entry(statuses));
    await repositories.copies.addCopy(userId, gameId, { storeId, kind, acquiredOn: null, familyOwner: null });
    const game = await repositories.games.findById(userId, gameId);
    return game?.copies[0].id ?? "";
  }

  async function copyOf(userId: string, title: string) {
    const library = await repositories.games.listLibrary(userId);
    return library.find((game) => game.title === title)?.copies[0];
  }

  it("lista las copias de Steam con su título, y no las de otra tienda", async () => {
    await addWithCopy(USER_A, statusesA, 72, "Portal 2", "family");
    const epic = (await repositories.stores.listAvailable(USER_A)).find((store) => store.slug === "epic-games");
    await addWithCopy(USER_A, statusesA, 1, "Rocket League", "family", epic?.id);

    const refs = await repositories.copies.listFamilyRefs(USER_A, steamId);

    expect(refs).toEqual([expect.objectContaining({ title: "Portal 2", kind: "family", lostAt: null })]);
  });

  it("Deshacer", async () => {
    await addWithCopy(USER_A, statusesA, 72, "Portal 2", "family");
    const plan = planFamilyExit(await repositories.copies.listFamilyRefs(USER_A, steamId), TODAY);
    await repositories.copies.leaveFamily(USER_A, plan);
    const left = await copyOf(USER_A, "Portal 2");

    const restored = await repositories.copies.undoLeaveFamily(USER_A, plan.copyIds);

    expect(left).toMatchObject({ lostAt: TODAY, lostReason: "left_family" });
    expect(restored).toBe(1);
    expect(await copyOf(USER_A, "Portal 2")).toMatchObject({ kind: "family", lostAt: null, lostReason: null });
  });

  it("no recupera una copia perdida antes con el mismo motivo que no estaba en la salida", async () => {
    const before = await addWithCopy(USER_A, statusesA, 1, "Limbo", "family");
    await repositories.copies.markLost(USER_A, before, markCopyLost("2025-05-01", "left_family"));
    await addWithCopy(USER_A, statusesA, 72, "Portal 2", "family");
    const plan = planFamilyExit(await repositories.copies.listFamilyRefs(USER_A, steamId), TODAY);
    await repositories.copies.leaveFamily(USER_A, plan);

    await repositories.copies.undoLeaveFamily(USER_A, plan.copyIds);

    expect(await copyOf(USER_A, "Limbo")).toMatchObject({ lostAt: "2025-05-01", lostReason: "left_family" });
    expect(await copyOf(USER_A, "Portal 2")).toMatchObject({ lostAt: null });
  });

  it("ignora un id de otra copia y uno que no existe", async () => {
    const sold = await addWithCopy(USER_A, statusesA, 3, "Hades", "purchased");
    await repositories.copies.markLost(USER_A, sold, markCopyLost(TODAY, "sold"));

    const restored = await repositories.copies.undoLeaveFamily(USER_A, [sold, MISSING_ID]);

    expect(restored).toBe(0);
    expect(await copyOf(USER_A, "Hades")).toMatchObject({ lostReason: "sold" });
  });

  it("el usuario A no ve ni cambia nada del B al salir de la familia", async () => {
    const statusesB = await seedStatuses(repositories, USER_B);
    const portalB = await addWithCopy(USER_B, statusesB, 72, "Portal 2", "family");

    await repositories.copies.leaveFamily(USER_A, { copyIds: [portalB], titles: ["Portal 2"], mark: markCopyLost(TODAY, "left_family") });

    expect(await repositories.copies.listFamilyRefs(USER_A, steamId)).toEqual([]);
    expect(await copyOf(USER_B, "Portal 2")).toMatchObject({ lostAt: null });
  });

  it("el usuario A no ve ni cambia nada del B al deshacer", async () => {
    const statusesB = await seedStatuses(repositories, USER_B);
    const portalB = await addWithCopy(USER_B, statusesB, 72, "Portal 2", "family");
    await repositories.copies.markLost(USER_B, portalB, markCopyLost(TODAY, "left_family"));

    const restored = await repositories.copies.undoLeaveFamily(USER_A, [portalB]);

    expect(restored).toBe(0);
    expect(await copyOf(USER_B, "Portal 2")).toMatchObject({ lostAt: TODAY });
  });
});
