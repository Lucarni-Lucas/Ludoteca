import { AppError } from "@/shared/app-error";

export class StatusNotFoundError extends AppError {
  readonly code = "STATUS_NOT_FOUND";

  constructor() {
    super("No encontramos ese estado.");
  }
}

export class StatusNameRequiredError extends AppError {
  readonly code = "STATUS_NAME_REQUIRED";

  constructor() {
    super("Poné un nombre para el estado");
  }
}

export class StatusNameTooLongError extends AppError {
  readonly code = "STATUS_NAME_TOO_LONG";

  constructor(range: Readonly<{ max: number }>) {
    super(`El nombre puede tener hasta ${range.max} caracteres`, { params: range });
  }
}

export class StatusNameTakenError extends AppError {
  readonly code = "STATUS_NAME_TAKEN";

  constructor() {
    super("Ya tenés un estado con ese nombre");
  }
}

export class DefaultStatusRemovalError extends AppError {
  readonly code = "DEFAULT_STATUS_REMOVAL";

  constructor() {
    super("Los estados de fábrica no se borran: desactivalo si no lo usás");
  }
}

/** La cantidad va como parámetro: «Primero pasá estos 2 juegos a otro estado». */
export class StatusInUseError extends AppError {
  readonly code = "STATUS_IN_USE";

  constructor(usage: Readonly<{ count: number }>) {
    super(`Primero pasá estos ${usage.count} juegos a otro estado`, { params: usage });
  }
}

export class ReasonNameRequiredError extends AppError {
  readonly code = "REASON_NAME_REQUIRED";

  constructor() {
    super("Poné un nombre para el motivo");
  }
}

export class ReasonNameTooLongError extends AppError {
  readonly code = "REASON_NAME_TOO_LONG";

  constructor(range: Readonly<{ max: number }>) {
    super(`El motivo puede tener hasta ${range.max} caracteres`, { params: range });
  }
}

export class ReasonNameTakenError extends AppError {
  readonly code = "REASON_NAME_TAKEN";

  constructor() {
    super("Ya tenés un motivo con ese nombre");
  }
}

export class ReasonNotFoundError extends AppError {
  readonly code = "REASON_NOT_FOUND";

  constructor() {
    super("No encontramos ese motivo.");
  }
}

/** «Jugado» pone la marca «Sin fin» y «Completado» la saca: el cambio se acepta en el aviso (`04` design.md §22). */
export class EndlessChangeNotAcceptedError extends AppError {
  readonly code = "ENDLESS_CHANGE_NOT_ACCEPTED";

  constructor() {
    super("Ese estado cambia la marca «Sin fin»: aceptá el aviso para guardarlo.");
  }
}
