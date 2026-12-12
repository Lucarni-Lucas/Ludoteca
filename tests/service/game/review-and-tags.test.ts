import { describe, expect, it, vi } from "vitest";

import { GameNotFoundError, ReviewTooLongError } from "@/model/game/errors";
import type { LibraryGame } from "@/model/game/library-game";
import { createReviewService } from "@/service/game/review-service";
import { createTagService } from "@/service/game/tag-service";

import { buildGame } from "../../model/game/library-fixtures";
import { USER_ID } from "./fakes";

const HOLLOW = buildGame({ id: "hollow", title: "Hollow Knight" });
const SEA = buildGame({ id: "sea", title: "Sea of Thieves", tags: ["Online"] });

function buildRepo(games: readonly LibraryGame[] = [HOLLOW, SEA], lists: readonly (readonly string[])[] = [["Online"], ["Narrativo"]]) {
  return {
    findById: vi.fn(async (_userId: string, gameId: string) => games.find(({ id }) => id === gameId) ?? null),
    updateReview: vi.fn(async (_userId: string, _gameId: string, _review: string | null) => undefined),
    updateTags: vi.fn(async (_userId: string, _gameId: string, _tags: readonly string[]) => undefined),
    listTagLists: vi.fn(async () => lists),
  };
}

describe("ReviewService", () => {
  it("Escribir la reseña", async () => {
    const gameRepo = buildRepo();

    const change = await createReviewService({ gameRepo }).saveReview(USER_ID, "hollow", "  Una joya.  ");

    expect(change).toBe("saved");
    expect(gameRepo.updateReview).toHaveBeenCalledWith(USER_ID, "hollow", "Una joya.");
  });

  it("vaciarla la borra", async () => {
    const gameRepo = buildRepo();

    const change = await createReviewService({ gameRepo }).saveReview(USER_ID, "hollow", "   ");

    expect(change).toBe("cleared");
    expect(gameRepo.updateReview).toHaveBeenCalledWith(USER_ID, "hollow", null);
  });

  it("una reseña demasiado larga no llega al repositorio", async () => {
    const gameRepo = buildRepo();

    const save = createReviewService({ gameRepo }).saveReview(USER_ID, "hollow", "a".repeat(10_001));

    await expect(save).rejects.toThrow(ReviewTooLongError);
    expect(gameRepo.updateReview).not.toHaveBeenCalled();
  });

  it("un juego de otro usuario da GameNotFoundError", async () => {
    const gameRepo = buildRepo();

    const save = createReviewService({ gameRepo }).saveReview(USER_ID, "ajeno", "Texto");

    await expect(save).rejects.toThrow(GameNotFoundError);
  });
});

describe("TagService", () => {
  it("Etiqueta nueva", async () => {
    const gameRepo = buildRepo();

    const tags = await createTagService({ gameRepo }).addTag(USER_ID, "sea", "Para jugar con amigos");

    expect(tags).toEqual(["Online", "Para jugar con amigos"]);
    expect(gameRepo.updateTags).toHaveBeenCalledWith(USER_ID, "sea", ["Online", "Para jugar con amigos"]);
  });

  it("toma la escritura que ya usa el usuario", async () => {
    const gameRepo = buildRepo();

    const tags = await createTagService({ gameRepo }).addTag(USER_ID, "hollow", "narrativo");

    expect(tags).toEqual(["Narrativo"]);
  });

  it("una que el juego ya tiene no escribe", async () => {
    const gameRepo = buildRepo();

    await createTagService({ gameRepo }).addTag(USER_ID, "sea", "online");

    expect(gameRepo.updateTags).not.toHaveBeenCalled();
  });

  it("quitar una etiqueta guarda el resto", async () => {
    const gameRepo = buildRepo();

    const tags = await createTagService({ gameRepo }).removeTag(USER_ID, "sea", "Online");

    expect(tags).toEqual([]);
    expect(gameRepo.updateTags).toHaveBeenCalledWith(USER_ID, "sea", []);
  });

  it("un juego de otro usuario da GameNotFoundError", async () => {
    const gameRepo = buildRepo();

    const add = createTagService({ gameRepo }).addTag(USER_ID, "ajeno", "Etiqueta");

    await expect(add).rejects.toThrow(GameNotFoundError);
    expect(gameRepo.updateTags).not.toHaveBeenCalled();
  });
});
