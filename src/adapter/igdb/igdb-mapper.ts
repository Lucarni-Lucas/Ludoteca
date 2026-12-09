import type { AlternativeNames, IgdbGameData, IgdbSearchResult } from "@/model/game/catalog";
import { isMultiplayerOnly } from "@/model/import/game-modes";
import type { MatchedGame } from "@/model/import/import-entry";

import type {
  IgdbAlternativeNameDto,
  IgdbAlternativeNamesDto,
  IgdbBatchGameDto,
  IgdbGameDto,
  IgdbInvolvedCompanyDto,
  IgdbSearchGameDto,
  IgdbTimeToBeatDto,
} from "./dto/igdb-dto";

const IMAGE_BASE_URL = "https://images.igdb.com/igdb/image/upload";
const COVER_SMALL = "t_cover_small";
const COVER_BIG = "t_cover_big";
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_HOUR = 3600;
const DECIMAL_FACTOR = 10;

function toYear(releaseDate: number | undefined): number | null {
  return releaseDate === undefined ? null : new Date(releaseDate * MILLISECONDS_PER_SECOND).getUTCFullYear();
}

function toCoverUrl(game: IgdbSearchGameDto, size: string): string | null {
  const imageId = game.cover?.image_id;
  return imageId ? `${IMAGE_BASE_URL}/${size}/${imageId}.jpg` : null;
}

function toDeveloper(companies: readonly IgdbInvolvedCompanyDto[] | undefined): string | null {
  return companies?.find((company) => company.developer)?.company?.name ?? null;
}

function toHours(timeToBeat: IgdbTimeToBeatDto | undefined): number | null {
  const seconds = timeToBeat?.normally;
  return seconds === undefined ? null : Math.round((seconds / SECONDS_PER_HOUR) * DECIMAL_FACTOR) / DECIMAL_FACTOR;
}

/** IGDB trae algunos con espacios de más; se descartan los vacíos y los repetidos. */
function toNames(alternatives: readonly IgdbAlternativeNameDto[] | undefined): string[] {
  const names = (alternatives ?? []).flatMap((alternative) => alternative.name?.trim() || []);
  return [...new Set(names)];
}

export function toAlternativeNames(game: IgdbAlternativeNamesDto): AlternativeNames {
  return { igdbId: game.id, names: toNames(game.alternative_names) };
}

export function toSearchResult(game: IgdbSearchGameDto): IgdbSearchResult {
  return {
    igdbId: game.id,
    baseIgdbId: game.version_parent ?? game.id,
    title: game.name,
    year: toYear(game.first_release_date),
    coverUrl: toCoverUrl(game, COVER_SMALL),
  };
}

export function toGameData(game: IgdbGameDto, timeToBeat: IgdbTimeToBeatDto | undefined): IgdbGameData {
  const alternativeNames = toNames(game.alternative_names);

  return {
    igdbId: game.id,
    title: game.name,
    year: toYear(game.first_release_date),
    developer: toDeveloper(game.involved_companies),
    coverUrl: toCoverUrl(game, COVER_BIG),
    pageUrl: game.url ?? null,
    estimatedHours: toHours(timeToBeat),
    // IGDB no informa si un juego es sin fin: lo marca cada usuario.
    endless: false,
    // Solo si tiene alguno: sin nombres alternativos, el catálogo guarda la lista vacía.
    ...(alternativeNames.length > 0 ? { alternativeNames } : {}),
  };
}

export function toMatchedGame(game: IgdbBatchGameDto, timeToBeat: IgdbTimeToBeatDto | undefined): MatchedGame {
  const modes = (game.game_modes ?? []).flatMap((mode) => (mode.slug ? [mode.slug] : []));
  return { ...toGameData(game, timeToBeat), multiplayerOnly: isMultiplayerOnly(modes) };
}
