import type { CopyKind } from "@/model/copy/copy";
import type { IgdbGameData, IgdbSearchResult } from "@/model/game/catalog";
import type { SourceSummary } from "@/model/import/import-entry";
import { isNonGame } from "@/model/import/non-game";
import { matchByTitle } from "@/model/import/title-match";
import type { RelativeAge } from "@/model/store/relative-age";
import type { SteamSyncFailure } from "@/model/store/store-connection";
import { StatusNotFoundError } from "@/model/status/errors";
import { BACKLOG_KEY, findStatusByKey, PLAYING_KEY, type Status } from "@/model/status/status";

/**
 * Cuántos juegos nuevos se cruzan con IGDB por sincronización: los demás quedan para la próxima, sin historia.
 * Es el mismo tope de búsquedas por título de la importación (`04` design.md §7).
 */
export const MAX_NEW_GAMES_PER_SYNC = 30;

/** Un juego de la cuenta de Steam, como lo informa `GetOwnedGames`. */
export type SteamOwnedGame = Readonly<{
  appId: string;
  title: string;
  playtimeMinutes: number;
  /** Lo jugado en las últimas dos semanas; 0 si Steam no lo informa. */
  recentMinutes: number;
}>;

/** Una copia de Steam del usuario, con lo que la sincronización necesita para decidir (design.md §5). */
export type SteamCopyState = Readonly<{
  copyId: string;
  libraryGameId: string;
  storeGameId: string | null;
  kind: CopyKind;
  lostAt: string | null;
  storeAccountId: string | null;
  missingSince: string | null;
  playtimeMinutes: number | null;
}>;

/** Un juego de la biblioteca, para reconocer por IGDB los que llegan de Steam. */
export type LibraryGameRef = Readonly<{ libraryGameId: string; igdbId: number | null; title: string }>;

export type SteamSyncState = Readonly<{
  copies: readonly SteamCopyState[];
  /** Los appids que ya pasaron por la importación o la sincronización, confirmados o no (design.md §7). */
  historyAppIds: readonly string[];
  /** Los appids que el usuario está revisando en Importar. */
  openReviewAppIds: readonly string[];
  library: readonly LibraryGameRef[];
}>;

export type SteamSyncContext = Readonly<{
  accountId: string;
  today: string;
  /** Hasta confirmar la primera importación de la cuenta, no se suman juegos (design.md §7). */
  initialLoadDone: boolean;
}>;

export type CopyHoursUpdate = Readonly<{ copyId: string; playtimeMinutes: number; storeAccountId: string }>;

export type SteamSyncPlan = Readonly<{
  /** Horas y cuenta de las copias que aparecen; al aparecer, dejan de faltar. */
  updates: readonly CopyHoursUpdate[];
  /** Las copias de esta cuenta que dejaron de aparecer hoy. */
  missing: readonly string[];
  missingSince: string;
  newGames: readonly SteamOwnedGame[];
  /** Un appid de la cuenta que ya está como copia Familia: no se suma otra copia de Steam (design.md, Risks). */
  familyConflicts: readonly string[];
}>;

/** Familia nunca; «Ya no lo tengo», tampoco: la sincronización no la vuelve a tocar (design.md §5). */
function isSyncable(copy: SteamCopyState): copy is SteamCopyState & Readonly<{ storeGameId: string }> {
  return copy.storeGameId !== null && copy.kind !== "family" && copy.lostAt === null;
}

function belongsTo(copy: SteamCopyState, accountId: string): boolean {
  return copy.storeAccountId === null || copy.storeAccountId === accountId;
}

/** Solo se escribe lo que cambia: la cuenta entera pasa todos los días y casi nada se movió. */
function needsUpdate(copy: SteamCopyState, game: SteamOwnedGame, accountId: string): boolean {
  return copy.playtimeMinutes !== game.playtimeMinutes || copy.storeAccountId !== accountId || copy.missingSince !== null;
}

function isNewAppId(appId: string, state: SteamSyncState, known: ReadonlySet<string>): boolean {
  return !known.has(appId) && !state.historyAppIds.includes(appId) && !state.openReviewAppIds.includes(appId);
}

/**
 * Qué cambia en las copias que ya están y qué appids son nuevos. Solo escribe horas, cuenta y la marca de que
 * falta: nunca el tipo, el estado, el puntaje ni «Oculto» (spec «No pisar lo que cambió el usuario»).
 */
export function planSteamSync(owned: readonly SteamOwnedGame[], state: SteamSyncState, context: SteamSyncContext): SteamSyncPlan {
  const ownedById = new Map(owned.map((game) => [game.appId, game]));
  const syncable = state.copies.filter(isSyncable);

  const updates = syncable.flatMap((copy) => {
    const game = ownedById.get(copy.storeGameId);
    return game && belongsTo(copy, context.accountId) && needsUpdate(copy, game, context.accountId)
      ? [{ copyId: copy.copyId, playtimeMinutes: game.playtimeMinutes, storeAccountId: context.accountId }]
      : [];
  });
  // Solo falta lo que esta cuenta vio alguna vez: una copia sin cuenta nunca pasó por ella (design.md §5).
  const missing = syncable
    .filter((copy) => copy.storeAccountId === context.accountId && copy.missingSince === null && !ownedById.has(copy.storeGameId))
    .map((copy) => copy.copyId);

  const known = new Set(state.copies.flatMap((copy) => copy.storeGameId ?? []));
  const familyAppIds = new Set(state.copies.filter((copy) => copy.kind === "family").flatMap((copy) => copy.storeGameId ?? []));
  const newGames = context.initialLoadDone ? owned.filter((game) => isNewAppId(game.appId, state, known)) : [];

  return {
    updates,
    missing,
    missingSince: context.today,
    newGames,
    familyConflicts: owned.filter((game) => familyAppIds.has(game.appId)).map((game) => game.appId),
  };
}

/** El juego de IGDB de un appid nuevo, o `null` si no cruzó: entra a mano con el nombre de Steam. */
export type SteamGameMatch = IgdbGameData | null;

export type NewSyncGame = Readonly<{
  appId: string;
  catalog: Readonly<{ kind: "igdb"; game: IgdbGameData }> | Readonly<{ kind: "manual"; title: string }>;
  statusId: string;
  statusSince: string;
  playtimeMinutes: number;
}>;

export type SyncCopyAdoption = Readonly<{ copyId: string; appId: string; playtimeMinutes: number }>;

export type SyncCopyAddition = Readonly<{ libraryGameId: string; appId: string; playtimeMinutes: number }>;

export type NewSteamGamesPlan = Readonly<{
  games: readonly NewSyncGame[];
  adoptions: readonly SyncCopyAdoption[];
  copies: readonly SyncCopyAddition[];
  /** Una fila de historia por appid: así lo que el usuario saque después no vuelve. */
  historyAppIds: readonly string[];
  storeAccountId: string;
}>;

type NewGamesContext = Readonly<{ accountId: string; today: string; statuses: readonly Status[] }>;

type Outcome =
  | Readonly<{ kind: "game"; game: NewSyncGame }>
  | Readonly<{ kind: "adopt"; adoption: SyncCopyAdoption }>
  | Readonly<{ kind: "copy"; copy: SyncCopyAddition }>
  | Readonly<{ kind: "skip" }>;

function statusFor(statuses: readonly Status[], game: SteamOwnedGame): Status {
  const status = findStatusByKey(statuses, game.recentMinutes > 0 ? PLAYING_KEY : BACKLOG_KEY);

  if (!status) {
    throw new StatusNotFoundError();
  }

  return status;
}

/** Una copia de Steam sin appid que no es Familia: la cargó el usuario a mano, y ahora se reconoce. */
function adoptableCopy(state: SteamSyncState, libraryGameId: string): SteamCopyState | undefined {
  return state.copies.find(
    (copy) => copy.libraryGameId === libraryGameId && copy.storeGameId === null && copy.kind !== "family" && copy.lostAt === null,
  );
}

function hasOwnSteamCopy(state: SteamSyncState, libraryGameId: string): boolean {
  return state.copies.some((copy) => copy.libraryGameId === libraryGameId && copy.kind !== "family" && copy.lostAt === null);
}

function outcomeOf(game: SteamOwnedGame, match: SteamGameMatch, state: SteamSyncState, context: NewGamesContext): Outcome {
  if (isNonGame(game.title)) {
    return { kind: "skip" };
  }

  const inLibrary = match ? state.library.find((ref) => ref.igdbId === match.igdbId) : undefined;

  if (!inLibrary) {
    const status = statusFor(context.statuses, game);
    const catalog = match ? { kind: "igdb" as const, game: match } : { kind: "manual" as const, title: game.title };
    return {
      kind: "game",
      game: { appId: game.appId, catalog, statusId: status.id, statusSince: context.today, playtimeMinutes: game.playtimeMinutes },
    };
  }

  const adoptable = adoptableCopy(state, inLibrary.libraryGameId);

  if (adoptable) {
    return { kind: "adopt", adoption: { copyId: adoptable.copyId, appId: game.appId, playtimeMinutes: game.playtimeMinutes } };
  }

  // Un juego no recibe dos copias propias de Steam: la que ya tiene manda (`04` design.md §10).
  return hasOwnSteamCopy(state, inLibrary.libraryGameId)
    ? { kind: "skip" }
    : { kind: "copy", copy: { libraryGameId: inLibrary.libraryGameId, appId: game.appId, playtimeMinutes: game.playtimeMinutes } };
}

/**
 * Qué se hace con cada appid nuevo (design.md §7): un juego nuevo en Jugando o en Backlog, la adopción de una copia
 * a mano, una copia nueva en un juego que ya está, o nada si no es un juego. El estado de un juego que ya está
 * nunca cambia. Dos appids que cruzan con el mismo juego nuevo lo crean una sola vez.
 */
export function planNewSteamGames(
  games: readonly SteamOwnedGame[],
  matches: ReadonlyMap<string, SteamGameMatch>,
  state: SteamSyncState,
  context: NewGamesContext,
): NewSteamGamesPlan {
  const outcomes: Outcome[] = [];
  const created = new Set<number>();

  for (const game of games) {
    const match = matches.get(game.appId) ?? null;
    const outcome = outcomeOf(game, match, state, context);
    const repeated = outcome.kind === "game" && match !== null && created.has(match.igdbId);

    if (match && outcome.kind === "game") {
      created.add(match.igdbId);
    }

    outcomes.push(repeated ? { kind: "skip" } : outcome);
  }

  return {
    games: outcomes.flatMap((outcome) => (outcome.kind === "game" ? [outcome.game] : [])),
    adoptions: outcomes.flatMap((outcome) => (outcome.kind === "adopt" ? [outcome.adoption] : [])),
    copies: outcomes.flatMap((outcome) => (outcome.kind === "copy" ? [outcome.copy] : [])),
    historyAppIds: games.map((game) => game.appId),
    storeAccountId: context.accountId,
  };
}

/** Algo que sumó la sincronización y todavía no se avisó: un juego nuevo o la copia de Steam de uno que ya estaba. */
export type SyncNotice = Readonly<{ title: string; newGame: boolean }>;

/** Una copia de la cuenta conectada que Steam dejó de informar (spec «Juegos que desaparecen de Steam»). */
export type MissingCopy = Readonly<{ copyId: string; title: string }>;

/** Lo que vuelve de sincronizar: los títulos sumados, para el aviso flotante, o por qué falló. */
export type SteamSyncResult =
  | Readonly<{ kind: "synced"; newGames: readonly string[]; newCopies: readonly string[] }>
  | Readonly<{ kind: "failed"; failure: SteamSyncFailure }>;

/** Los títulos de lo que sumó el plan: los juegos nuevos y los que ya estaban y recibieron su copia de Steam. */
export function addedTitles(added: NewSteamGamesPlan, state: SteamSyncState): SteamSyncResult {
  const titleOf = new Map(state.library.map((ref) => [ref.libraryGameId, ref.title]));

  return {
    kind: "synced",
    newGames: added.games.map((game) => (game.catalog.kind === "igdb" ? game.catalog.game.title : game.catalog.title)),
    newCopies: added.copies.flatMap((copy) => titleOf.get(copy.libraryGameId) ?? []),
  };
}

/** Los que hay que buscar por título: no cruzaron por appid y son juegos. */
export function titlesToSearch(games: readonly SteamOwnedGame[], byAppId: ReadonlyMap<string, number>): readonly string[] {
  return games.filter((game) => !byAppId.has(game.appId) && !isNonGame(game.title)).map((game) => game.title);
}

/**
 * El juego de IGDB de cada appid nuevo: primero por appid, después por título, y solo si el título cruza solo
 * (`04` design.md §7). Sin cruce, `null`: entra a mano con el nombre de Steam.
 */
export function pickSteamMatches(
  games: readonly SteamOwnedGame[],
  byAppId: ReadonlyMap<string, number>,
  byTitle: ReadonlyMap<string, readonly IgdbSearchResult[]>,
): ReadonlyMap<string, number | null> {
  return new Map(
    games.map((game) => {
      const direct = byAppId.get(game.appId);

      if (direct !== undefined) {
        return [game.appId, direct];
      }

      const match = matchByTitle({ titles: [game.title], year: null }, byTitle.get(game.title) ?? []);
      return [game.appId, match.kind === "matched" ? match.result.igdbId : null];
    }),
  );
}

export type SyncNotices = Readonly<{ newGames: readonly string[]; newCopies: readonly string[] }>;

/** Los avisos pendientes repartidos como el aviso de la tarjeta: juegos nuevos y copias en juegos que ya estaban. */
export function splitNotices(notices: readonly SyncNotice[]): SyncNotices {
  return {
    newGames: notices.filter((notice) => notice.newGame).map((notice) => notice.title),
    newCopies: notices.filter((notice) => !notice.newGame).map((notice) => notice.title),
  };
}

/** La tarjeta de Steam conectada: cuándo sincronizó, la falla, y lo que hay que avisar (`05` design.md §8–§11). */
export type SteamCardView = Readonly<{
  lastSynced: RelativeAge | null;
  /** Falta la carga inicial y hay juegos de Steam esperando en Importar: se muestra el cartel (`05` §19). */
  pendingImport: boolean;
  failure: SteamSyncFailure | null;
  notices: SyncNotices;
  missing: readonly MissingCopy[];
}>;

/** Si queda algo de la cuenta de Steam esperando en Importar: las fuentes resumidas son solo la revisión abierta. */
export function hasPendingSteamReview(openSources: readonly Pick<SourceSummary, "source" | "itemCount">[]): boolean {
  return openSources.some((summary) => summary.source === "steam" && summary.itemCount > 0);
}

/**
 * El cartel «Confirmá la importación…» solo tiene sentido si falta la carga inicial y hay algo para confirmar: sin
 * filas abiertas no hay nada que el usuario pueda hacer en Importar (spec «Carga inicial»).
 */
export function needsImportConfirmation(initialLoadDone: boolean, pendingReview: boolean): boolean {
  return !initialLoadDone && pendingReview;
}
