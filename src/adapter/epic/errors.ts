import { AppError } from "@/shared/app-error";

/** Epic no respondió, respondió con error o con otra forma: el endpoint no es oficial (`09` design.md §9). */
export class EpicUnavailableError extends AppError {
  readonly code = "EPIC_UNAVAILABLE";

  constructor() {
    super("No pudimos consultar los juegos gratis de Epic.");
  }
}
