import { GameNotFoundError } from "@/model/game/errors";
import type { LibraryGame } from "@/model/game/library-game";
import { normalizeReview } from "@/model/game/review";

type ReviewServiceDependencies = Readonly<{
  gameRepo: Readonly<{
    findById(userId: string, gameId: string): Promise<LibraryGame | null>;
    updateReview(userId: string, gameId: string, review: string | null): Promise<void>;
  }>;
}>;

/** «saved» o «cleared»: la pantalla avisa «Reseña guardada» o «Reseña borrada». */
export type ReviewChange = "saved" | "cleared";

export type ReviewService = Readonly<{
  saveReview(userId: string, gameId: string, text: string | null): Promise<ReviewChange>;
}>;

export function createReviewService({ gameRepo }: ReviewServiceDependencies): ReviewService {
  return {
    async saveReview(userId, gameId, text) {
      const review = normalizeReview(text);

      if (!(await gameRepo.findById(userId, gameId))) {
        throw new GameNotFoundError();
      }

      await gameRepo.updateReview(userId, gameId, review);
      return review === null ? "cleared" : "saved";
    },
  };
}
