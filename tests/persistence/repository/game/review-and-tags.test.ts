import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GameNotFoundError } from "@/model/game/errors";
import type { Status } from "@/model/status/status";
import { createTagService } from "@/service/game/tag-service";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, type Repositories, seedStatuses } from "./game-fixtures";

describe("reseña y etiquetas en el repositorio de juegos", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statusesA = await seedStatuses(repositories, USER_A);
    statusesB = await seedStatuses(repositories, USER_B);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function addGame(userId: string, statuses: readonly Status[], igdbId: number, title: string): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(igdbId, title), entry(statuses));
    return gameId;
  }

  it("una reseña y dos etiquetas vuelven igual", async () => {
    const gameId = await addGame(USER_A, statusesA, 1, "Hollow Knight");

    await repositories.games.updateReview(USER_A, gameId, "Una joya.");
    await repositories.games.updateTags(USER_A, gameId, ["Metroidvania", "Difícil"]);

    const game = await repositories.games.findById(USER_A, gameId);
    expect(game).toMatchObject({ review: "Una joya.", tags: ["Metroidvania", "Difícil"] });
  });

  it("un juego sin reseña ni etiquetas vuelve como antes", async () => {
    const gameId = await addGame(USER_A, statusesA, 1, "Hollow Knight");
    await repositories.games.updateTags(USER_A, gameId, ["Corto"]);

    await repositories.games.updateTags(USER_A, gameId, []);
    await repositories.games.updateReview(USER_A, gameId, null);

    const [listed] = await repositories.games.listLibrary(USER_A);
    expect(listed).not.toHaveProperty("review");
    expect(listed).not.toHaveProperty("tags");
  });

  it("listUsedTags junta sin repetir las de todos los juegos del usuario", async () => {
    const hollow = await addGame(USER_A, statusesA, 1, "Hollow Knight");
    const hades = await addGame(USER_A, statusesA, 3, "Hades");
    const ofB = await addGame(USER_B, statusesB, 6, "Outer Wilds");
    await repositories.games.updateTags(USER_A, hollow, ["Narrativo", "Difícil"]);
    await repositories.games.updateTags(USER_A, hades, ["narrativo", "Roguelike"]);
    await repositories.games.updateTags(USER_B, ofB, ["Del B"]);

    const used = await createTagService({ gameRepo: repositories.games }).listUsedTags(USER_A);

    expect(used).toEqual(["Difícil", "Narrativo", "Roguelike"]);
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it("no cambia la reseña ni las etiquetas de un juego del B", async () => {
      const ofB = await addGame(USER_B, statusesB, 1, "Hollow Knight");
      await repositories.games.updateReview(USER_B, ofB, "Del B");

      const review = repositories.games.updateReview(USER_A, ofB, "Ajena");
      const tags = repositories.games.updateTags(USER_A, ofB, ["Ajena"]);

      await expect(review).rejects.toThrow(GameNotFoundError);
      await expect(tags).rejects.toThrow(GameNotFoundError);
      expect(await repositories.games.findById(USER_B, ofB)).toMatchObject({ review: "Del B" });
      expect(await repositories.games.findById(USER_B, ofB)).not.toHaveProperty("tags");
    });

    it("no ve las etiquetas del B", async () => {
      const ofB = await addGame(USER_B, statusesB, 1, "Hollow Knight");
      await repositories.games.updateTags(USER_B, ofB, ["Del B"]);

      const lists = await repositories.games.listTagLists(USER_A);

      expect(lists).toEqual([]);
    });
  });
});
