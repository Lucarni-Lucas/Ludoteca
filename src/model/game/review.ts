import { ReviewTooLongError } from "./errors";

export const MAX_REVIEW_LENGTH = 10_000;

/** La reseña sin espacios en los bordes; vacía es «sin reseña» (`07` design.md §9). */
export function normalizeReview(text: string | null): string | null {
  const trimmed = text?.trim() ?? "";

  if (trimmed.length > MAX_REVIEW_LENGTH) {
    throw new ReviewTooLongError({ max: MAX_REVIEW_LENGTH });
  }

  return trimmed === "" ? null : trimmed;
}
