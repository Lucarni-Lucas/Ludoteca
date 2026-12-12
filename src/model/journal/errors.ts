import { AppError } from "@/shared/app-error";

export class EmptyJournalEntryError extends AppError {
  readonly code = "EMPTY_JOURNAL_ENTRY";

  constructor() {
    super("Anotá cuánto jugaste o escribí algo");
  }
}

export class JournalDateInFutureError extends AppError {
  readonly code = "JOURNAL_DATE_IN_FUTURE";

  constructor() {
    super("La fecha no puede ser posterior a hoy");
  }
}

export class JournalDurationOutOfRangeError extends AppError {
  readonly code = "JOURNAL_DURATION_OUT_OF_RANGE";

  constructor(range: Readonly<{ maxHours: number }>) {
    super(`Poné las horas de 0 a ${range.maxHours} y los minutos de 0 a 59`, { params: range });
  }
}

export class JournalEntryNotFoundError extends AppError {
  readonly code = "JOURNAL_ENTRY_NOT_FOUND";

  constructor() {
    super("No encontramos esa entrada del diario.");
  }
}

/** El juego ya no está en «Abandonado», o el último cambio no fue el que lo llevó ahí (`07` design.md §7). */
export class NotAbandonedError extends AppError {
  readonly code = "NOT_ABANDONED";

  constructor() {
    super("Este juego ya no está en «Abandonado».");
  }
}
