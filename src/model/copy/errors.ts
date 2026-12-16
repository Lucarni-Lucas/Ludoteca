import { MAX_KIND_DETAIL_LENGTH } from "@/model/copy/copy";
import { AppError } from "@/shared/app-error";

export class CopyNotFoundError extends AppError {
  readonly code = "COPY_NOT_FOUND";

  constructor() {
    super("No encontramos esa copia.");
  }
}

export class CopyStoreMissingError extends AppError {
  readonly code = "COPY_STORE_MISSING";

  constructor() {
    super("Elegí la tienda de cada copia");
  }
}

export class KindDetailTooLongError extends AppError {
  readonly code = "KIND_DETAIL_TOO_LONG";

  constructor() {
    super(`El detalle puede tener hasta ${MAX_KIND_DETAIL_LENGTH} caracteres`, { params: { max: MAX_KIND_DETAIL_LENGTH } });
  }
}

/** «Deshacer» la salida de la familia cuando ninguna de esas copias sigue marcada por la salida. */
export class FamilyUndoNotFoundError extends AppError {
  readonly code = "FAMILY_UNDO_NOT_FOUND";

  constructor() {
    super("Ninguna de esas copias sigue marcada por la salida de la familia.");
  }
}

/** Vincular a una suscripción una copia que no es de tipo Suscripción (`09` design.md §7). */
export class CopyNotSubscriptionError extends AppError {
  readonly code = "COPY_NOT_SUBSCRIPTION";

  constructor() {
    super("Solo una copia de tipo Suscripción se vincula a una suscripción.");
  }
}

/** «Vincular juegos» con una copia que ya no está vigente o ya está vinculada: no se vincula ninguna. */
export class CopyNotLinkableError extends AppError {
  readonly code = "COPY_NOT_LINKABLE";

  constructor() {
    super("Alguna de esas copias ya está vinculada o ya no la tenés.");
  }
}
