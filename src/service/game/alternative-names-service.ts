import type { AlternativeNames } from "@/model/game/catalog";
import { logger } from "@/shared/logger";

/** El máximo por consulta de IGDB: alcanza para una biblioteca entera en una o dos visitas (`06` design.md §7). */
export const ALTERNATIVE_NAMES_BATCH = 500;

type AlternativeNamesServiceDependencies = Readonly<{
  alternativeNamesRepo: Readonly<{
    listMissing(userId: string, limit: number): Promise<readonly number[]>;
    save(userId: string, requested: readonly number[], found: readonly AlternativeNames[]): Promise<void>;
  }>;
  igdb: Readonly<{ getAlternativeNames(igdbIds: readonly number[]): Promise<readonly AlternativeNames[]> }>;
}>;

export type AlternativeNamesService = Readonly<{
  /** Completa los nombres alternativos que faltan. No falla: si IGDB no responde, queda para la próxima visita. */
  fillMissing(userId: string): Promise<void>;
}>;

export function createAlternativeNamesService({
  alternativeNamesRepo,
  igdb,
}: AlternativeNamesServiceDependencies): AlternativeNamesService {
  return {
    async fillMissing(userId) {
      try {
        const missing = await alternativeNamesRepo.listMissing(userId, ALTERNATIVE_NAMES_BATCH);

        if (missing.length === 0) {
          return;
        }

        await alternativeNamesRepo.save(userId, missing, await igdb.getAlternativeNames(missing));
      } catch (error) {
        // Corre después de responder la página: no afecta lo que el usuario está haciendo.
        logger.warn("No se pudieron completar los nombres alternativos", { error });
      }
    },
  };
}
