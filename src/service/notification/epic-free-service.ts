import type { IgdbSearchResult } from "@/model/game/catalog";
import type { MatchedGame } from "@/model/import/import-entry";
import {
  type EpicFreeGame,
  epicIdCandidates,
  type EpicIgdbAnswers,
  type EpicPromotion,
  epicSearchTitle,
  freeNow,
  type ResolvedEpicFreeGame,
  resolveEpicFreeGames,
} from "@/model/notification/epic-free";
import type { InstantClock } from "@/shared/clock";
import { logger } from "@/shared/logger";

type EpicFreeServiceDependencies = Readonly<{
  epic: Readonly<{ listPromotions(): Promise<readonly EpicPromotion[]> }>;
  igdb: Readonly<{
    findByExternalIds(store: "epic", uids: readonly string[]): Promise<ReadonlyMap<string, number>>;
    searchMany(titles: readonly string[]): Promise<ReadonlyMap<string, readonly IgdbSearchResult[]>>;
    getGamesData(igdbIds: readonly number[]): Promise<ReadonlyMap<number, MatchedGame>>;
  }>;
  clock: InstantClock;
}>;

export type EpicFreeService = Readonly<{
  /** Los gratis de hoy con su juego de IGDB, una vez por corrida y no por usuario (`09` design.md §9). */
  resolveFreeGames(): Promise<readonly ResolvedEpicFreeGame[]>;
}>;

const NO_ANSWERS: EpicIgdbAnswers = { byUid: new Map(), baseOf: new Map(), byTitle: new Map() };

function codeOf(error: unknown): string {
  return error instanceof Error && "code" in error ? String(error.code) : "desconocido";
}

export function createEpicFreeService({ epic, igdb, clock }: EpicFreeServiceDependencies): EpicFreeService {
  /** Tres pedidos para todos los gratis: los IDs externos, los juegos base de los que cruzaron y los títulos. */
  async function askIgdb(freeGames: readonly EpicFreeGame[]): Promise<EpicIgdbAnswers> {
    const byUid = await igdb.findByExternalIds("epic", [...new Set(freeGames.flatMap(epicIdCandidates))]);
    const games = await (byUid.size > 0 ? igdb.getGamesData([...new Set(byUid.values())]) : Promise.resolve(new Map<number, MatchedGame>()));
    const baseOf = new Map([...games].map(([id, game]) => [id, game.igdbId]));
    const titles = [...new Set(freeGames.map((game) => epicSearchTitle(game.title)))];
    const byTitle = await igdb.searchMany(titles);
    return { byUid, baseOf, byTitle };
  }

  return {
    async resolveFreeGames() {
      let promotions: readonly EpicPromotion[];

      try {
        promotions = await epic.listPromotions();
      } catch (error) {
        logger.warn("No se pudieron traer los gratis de Epic", { code: codeOf(error) });
        return [];
      }

      const freeGames = freeNow(promotions, clock.now());

      if (freeGames.length === 0) {
        return [];
      }

      try {
        return resolveEpicFreeGames(freeGames, await askIgdb(freeGames));
      } catch (error) {
        // Sin IGDB solo cruzan los juegos cargados a mano, por su título.
        logger.warn("No se pudieron cruzar los gratis de Epic con IGDB", { code: codeOf(error) });
        return resolveEpicFreeGames(freeGames, NO_ANSWERS);
      }
    },
  };
}
