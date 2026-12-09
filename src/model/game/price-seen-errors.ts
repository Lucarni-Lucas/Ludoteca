import { AppError } from "@/shared/app-error";

export class InvalidCurrencyError extends AppError {
  readonly code = "INVALID_CURRENCY";

  constructor() {
    super("Elegí una moneda de la lista.");
  }
}

export class PriceCurrencyMissingError extends AppError {
  readonly code = "PRICE_CURRENCY_MISSING";

  constructor() {
    super("Elegí la moneda del precio");
  }
}

export class PriceSeenDateInFutureError extends AppError {
  readonly code = "PRICE_SEEN_DATE_IN_FUTURE";

  constructor() {
    super("La fecha en que lo viste no puede ser posterior a hoy");
  }
}

export class PriceSeenNotFoundError extends AppError {
  readonly code = "PRICE_SEEN_NOT_FOUND";

  constructor() {
    super("No encontramos lo que anotaste.");
  }
}
