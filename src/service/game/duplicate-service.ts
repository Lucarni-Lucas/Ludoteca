type DuplicateServiceDependencies = Readonly<{
  gameRepo: Readonly<{
    setDuplicateWarning(userId: string, gameIds: readonly string[], on: boolean): Promise<void>;
  }>;
}>;

export type DuplicateService = Readonly<{
  /** «No avisar más», «No avisar por ninguno» y el interruptor de la ficha (`06` design.md §10). */
  setWarning(userId: string, gameIds: readonly string[], on: boolean): Promise<void>;
}>;

/** Aparte del servicio de la biblioteca, como las horas jugadas: solo guarda, y el repositorio ya filtra por usuario. */
export function createDuplicateService({ gameRepo }: DuplicateServiceDependencies): DuplicateService {
  return {
    setWarning(userId, gameIds, on) {
      return gameRepo.setDuplicateWarning(userId, gameIds, on);
    },
  };
}
