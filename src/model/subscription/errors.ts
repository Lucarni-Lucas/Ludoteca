import { AppError } from "@/shared/app-error";

import { MAX_SUBSCRIPTION_DESCRIPTION_LENGTH, MAX_SUBSCRIPTION_NAME_LENGTH } from "./subscription";

export class SubscriptionNameRequiredError extends AppError {
  readonly code = "SUBSCRIPTION_NAME_REQUIRED";

  constructor() {
    super("Escribí el nombre de la suscripción");
  }
}

export class SubscriptionNameTooLongError extends AppError {
  readonly code = "SUBSCRIPTION_NAME_TOO_LONG";

  constructor() {
    super(`El nombre puede tener hasta ${MAX_SUBSCRIPTION_NAME_LENGTH} caracteres`, {
      params: { max: MAX_SUBSCRIPTION_NAME_LENGTH },
    });
  }
}

export class SubscriptionDescriptionTooLongError extends AppError {
  readonly code = "SUBSCRIPTION_DESCRIPTION_TOO_LONG";

  constructor() {
    super(`La descripción puede tener hasta ${MAX_SUBSCRIPTION_DESCRIPTION_LENGTH} caracteres`, {
      params: { max: MAX_SUBSCRIPTION_DESCRIPTION_LENGTH },
    });
  }
}

export class InvalidBillingPeriodError extends AppError {
  readonly code = "INVALID_BILLING_PERIOD";

  constructor() {
    super("Elegí cada cuánto se cobra: mensual, trimestral, semestral o anual");
  }
}

export class SubscriptionPriceNegativeError extends AppError {
  readonly code = "SUBSCRIPTION_PRICE_NEGATIVE";

  constructor() {
    super("El precio no puede ser negativo");
  }
}

export class ExpiryBeforeStartError extends AppError {
  readonly code = "EXPIRY_BEFORE_START";

  constructor() {
    super("El vencimiento tiene que ser posterior a la fecha desde la que la tenés");
  }
}

export class ReactivationDateNotFutureError extends AppError {
  readonly code = "REACTIVATION_DATE_NOT_FUTURE";

  constructor() {
    super("La nueva fecha de vencimiento tiene que ser posterior a hoy");
  }
}

export class SubscriptionNotFoundError extends AppError {
  readonly code = "SUBSCRIPTION_NOT_FOUND";

  constructor() {
    super("No encontramos esa suscripción.");
  }
}

/** Vincular juegos o terminar una suscripción que ya está en «Terminadas». */
export class SubscriptionNotActiveError extends AppError {
  readonly code = "SUBSCRIPTION_NOT_ACTIVE";

  constructor() {
    super("Esa suscripción ya terminó.");
  }
}

/** Reactivar una que no terminó. */
export class SubscriptionNotEndedError extends AppError {
  readonly code = "SUBSCRIPTION_NOT_ENDED";

  constructor() {
    super("Esa suscripción sigue activa.");
  }
}

/** Editar una suscripción como si fuera de la otra clase: se renueva o no se cambia al agregarla. */
export class SubscriptionKindMismatchError extends AppError {
  readonly code = "SUBSCRIPTION_KIND_MISMATCH";

  constructor() {
    super("Esa suscripción es de la otra clase: no se puede cambiar si se renueva o no.");
  }
}
