import type { Copy } from "@/model/copy/copy";
import type { CatalogSource } from "@/model/game/catalog";
import type { PriceSeen } from "@/model/game/price-seen";
import type { JournalName } from "@/model/journal/journal-entry";
import type { Status } from "@/model/status/status";

const MINUTES_PER_HOUR = 60;
const DECIMAL_FACTOR = 10;
const THOUSAND = 1000;
const THOUSANDS_DIGITS = 3;

export type GameCorrections = Readonly<{
  estimatedHours: number | null;
  endless: boolean | null;
  coverUrl: string | null;
  /** «Lo completé al 100%» desde «Editar»: solo vale en «Completado» (`04` design.md §22). */
  hundredPercent?: boolean;
}>;

/** Datos planos: esta misma forma viaja al navegador, donde corren los filtros. */
export type LibraryGame = Readonly<{
  id: string;
  catalogGameId: string;
  igdbId: number | null;
  source: CatalogSource;
  title: string;
  year: number | null;
  developer: string | null;
  pageUrl: string | null;
  catalog: Readonly<{ estimatedHours: number | null; endless: boolean; coverUrl: string | null }>;
  corrections: GameCorrections;
  status: Status;
  statusSince: string;
  score: number | null;
  hidden: boolean;
  addedAt: string;
  copies: readonly Copy[];
  /** El total que cargó el usuario; `null` si no cargó ninguno (design.md §20). */
  manualPlayedMinutes: number | null;
  /** La duración principal de HowLongToBeat que trajo IGN al importar; no es una corrección (`04` §16). */
  hltbHours?: number;
  /** La marca «100%» de un juego en «Completado»; vacío es `false`, como en los juegos de siempre. */
  hundredPercent?: boolean;
  /** Los otros nombres del juego en IGDB («GTA V»); solo si hay alguno (`06` design.md §7). */
  alternativeNames?: readonly string[];
  /** «Avisar si está repetido»; vacío es prendido, como en los juegos de siempre (`06` design.md §10). */
  warnDuplicate?: boolean;
  /** Dónde comprarlo; solo si hay algo anotado, lo más reciente primero (`06` design.md §11). */
  pricesSeen?: readonly PriceSeen[];
  /** La suma de las sesiones del diario; solo si hay alguna (`07` design.md §3). */
  sessionMinutes?: number;
  /** Los motivos del abandono actual; solo si el juego sigue en «Abandonado» y hay alguno (`07` design.md §3). */
  abandonment?: Abandonment;
  /** La reseña; solo si tiene (`07` design.md §9). */
  review?: string;
  /** Las etiquetas libres; solo si tiene alguna (`07` design.md §10). */
  tags?: readonly string[];
}>;

/** Los motivos del último paso a «Abandonado», con los nombres ya resueltos. La nota y las horas quedan en el diario. */
export type Abandonment = Readonly<{ reasons: readonly JournalName[] }>;

type GameData = Pick<LibraryGame, "catalog" | "corrections" | "hltbHours">;

export function effectiveEndless(game: GameData): boolean {
  return game.corrections.endless ?? game.catalog.endless;
}

/**
 * La tuya, si no la de IGDB, si no la de HowLongToBeat (`04` §16). Un juego sin fin no tiene duración,
 * aunque el catálogo o una corrección vieja digan otra cosa.
 */
export function effectiveHours(game: GameData): number | null {
  if (effectiveEndless(game)) {
    return null;
  }

  return game.corrections.estimatedHours ?? game.catalog.estimatedHours ?? game.hltbHours ?? null;
}

export function effectiveCover(game: GameData): string | null {
  return game.corrections.coverUrl ?? game.catalog.coverUrl;
}

export function formatHours(hours: number): string {
  return String(Math.round(hours * DECIMAL_FACTOR) / DECIMAL_FACTOR);
}

function groupThousands(integer: number, separator: string): string {
  const digits = String(integer);
  const groups: string[] = [];

  for (let end = digits.length; end > 0; end -= THOUSANDS_DIGITS) {
    groups.unshift(digits.slice(Math.max(0, end - THOUSANDS_DIGITS), end));
  }

  return groups.join(separator);
}

/** Las horas de la tarjeta: desde mil, enteras y con separador de miles; abajo, como en el resto de la app. */
export function formatCardHours(hours: number, thousandsSeparator: string): string {
  const shown = formatHours(hours);
  return Number(shown) < THOUSAND ? shown : groupThousands(Math.round(hours), thousandsSeparator);
}

export type DurationInfo =
  | Readonly<{ type: "endless" }>
  | Readonly<{ type: "unknown" }>
  | Readonly<{ type: "hours"; hours: number }>;

export function durationInfo(game: GameData): DurationInfo {
  if (effectiveEndless(game)) {
    return { type: "endless" };
  }

  const hours = effectiveHours(game);
  return hours === null ? { type: "unknown" } : { type: "hours", hours };
}

export type DurationSource = "own" | "igdb" | "hltb";

/** De dónde sale la duración que se muestra; `null` si no hay ninguna o el juego es sin fin. */
export function durationSource(game: GameData & Pick<LibraryGame, "source">): DurationSource | null {
  if (effectiveHours(game) === null) {
    return null;
  }

  if (game.corrections.estimatedHours !== null) {
    return "own";
  }

  if (game.catalog.estimatedHours === null) {
    return "hltb";
  }

  return isManual(game) ? null : "igdb";
}

export type CorrectionsForm = Readonly<{
  estimatedHours: number | null;
  endless: boolean;
  coverUrl: string | null;
  /** Solo si el juego está en «Completado»: la casilla «Lo completé al 100%» de «Editar». */
  hundredPercent?: boolean;
}>;

/** Vacío significa «usá el catálogo»: si la marca coincide con la del catálogo, no es una corrección. */
export function toCorrections(game: GameData, form: CorrectionsForm): GameCorrections {
  return {
    estimatedHours: form.estimatedHours,
    endless: form.endless === game.catalog.endless ? null : form.endless,
    coverUrl: form.coverUrl,
    ...(form.hundredPercent === undefined ? {} : { hundredPercent: form.hundredPercent }),
  };
}

type PlayedData = Pick<LibraryGame, "copies" | "manualPlayedMinutes" | "sessionMinutes">;

/**
 * El total a mano manda; si no hay, lo que informan las tiendas; si ninguna informa más de 0 h, la suma de las
 * sesiones del diario (`07` design.md §5). Una copia en 0 h no tapa las sesiones: el juego se jugó en otro lado.
 */
export function playedMinutes(game: PlayedData): number {
  if (game.manualPlayedMinutes !== null) {
    return game.manualPlayedMinutes;
  }

  const store = game.copies.reduce((total, copy) => total + (copy.playtimeMinutes ?? 0), 0);
  return store > 0 ? store : (game.sessionMinutes ?? store);
}

export function playedHours(game: PlayedData): number {
  return playedMinutes(game) / MINUTES_PER_HOUR;
}

/** Un juego sin copias, sin total a mano y sin sesiones no tiene horas que mostrar, filtrar ni ordenar. */
export function hasPlayedHours(game: PlayedData): boolean {
  return game.manualPlayedMinutes !== null || game.copies.length > 0 || game.sessionMinutes !== undefined;
}

export function isManual(game: Pick<LibraryGame, "source">): boolean {
  return game.source === "manual";
}
