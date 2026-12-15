import type { Copy } from "@/model/copy/copy";
import type { IgdbSearchResult } from "@/model/game/catalog";
import { withoutEdition } from "@/model/import/edition";
import { matchByTitle } from "@/model/import/title-match";
import { isOwned } from "@/model/copy/ownership";
import { normalizeText } from "@/model/game/normalize-text";
import type { Status } from "@/model/status/status";
import { BACKLOG_KEY, WISHLIST_KEY } from "@/model/status/status";
import type { NoticeSettings } from "@/model/account/settings";
import { appDateOf } from "@/shared/clock";

import { sentKey } from "./notice";

/** Una promoción de Epic tal como la trae el adapter: `paidPercentage` es lo que se paga, 0 es gratis. */
export type EpicPromotionWindow = Readonly<{ startsAt: string; endsAt: string; paidPercentage: number }>;

export type EpicPromotion = Readonly<{
  offerId: string;
  namespace: string;
  itemIds: readonly string[];
  /** El catálogo que aparece en las direcciones de sus imágenes: en los gratis de fiestas es el del juego. */
  imageNamespaces: readonly string[];
  title: string;
  offerType: string;
  /** La página del juego en Epic, o la de los gratis si Epic no trae la del juego. */
  storeUrl: string;
  promotions: readonly EpicPromotionWindow[];
}>;

/** Un juego gratis ahora, con la promoción que lo hace gratis. */
export type EpicFreeGame = Readonly<{
  offerId: string;
  namespace: string;
  itemIds: readonly string[];
  imageNamespaces: readonly string[];
  title: string;
  storeUrl: string;
  startsAt: string;
  endsAt: string;
  /** Una por promoción: el mismo juego gratis otro año es otra promoción (spec «una sola vez por cada promoción»). */
  key: string;
}>;

/** El juego gratis con su juego de IGDB, si se pudo cruzar (`09` design.md §9). */
export type ResolvedEpicFreeGame = EpicFreeGame & Readonly<{ igdbId: number | null }>;

const FREE = 0;
const ADD_ON = "ADD_ON";
const ONE_MS = 1;

function isFreeAt(window: EpicPromotionWindow, now: number): boolean {
  return window.paidPercentage === FREE && Date.parse(window.startsAt) <= now && now < Date.parse(window.endsAt);
}

/**
 * Los que están gratis ahora: alguna promoción vigente al 0 %, aunque haya otra al 50 % a la vez. Los complementos
 * no cuentan, y los próximos («Mystery Game») esperan a estar vigentes.
 */
export function freeNow(promotions: readonly EpicPromotion[], now: Date): readonly EpicFreeGame[] {
  const instant = now.getTime();

  return promotions.flatMap((promotion) => {
    const window = promotion.offerType === ADD_ON ? undefined : promotion.promotions.find((candidate) => isFreeAt(candidate, instant));

    if (!window) {
      return [];
    }

    return [
      {
        offerId: promotion.offerId,
        namespace: promotion.namespace,
        itemIds: promotion.itemIds,
        imageNamespaces: promotion.imageNamespaces,
        title: promotion.title,
        storeUrl: promotion.storeUrl,
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        key: `${promotion.namespace}:${promotion.offerId}:${window.startsAt}`,
      },
    ];
  });
}

/**
 * Los IDs con que se busca el juego en IGDB, en orden y sin repetir: el catálogo, los ítems, la oferta y, como un
 * intento más, el catálogo de las imágenes. En los gratis de fiestas los tres primeros son los del envoltorio de
 * Epic y no los del juego (`09` design.md §9).
 */
export function epicIdCandidates(game: Pick<EpicFreeGame, "namespace" | "itemIds" | "offerId" | "imageNamespaces">): readonly string[] {
  return [...new Set([game.namespace, ...game.itemIds, game.offerId, ...game.imageNamespaces])];
}

/** Lo que se busca en IGDB: el título sin la edición, porque se avisa del juego base (`09` design.md §9). */
export function epicSearchTitle(title: string): string {
  return withoutEdition(title) ?? title;
}

/** Lo que devolvió IGDB para los gratis: por ID externo, el id base de cada juego, y lo buscado por título. */
export type EpicIgdbAnswers = Readonly<{
  /** uid de Epic → juego de IGDB. */
  byUid: ReadonlyMap<string, number>;
  /** juego de IGDB → su juego base. */
  baseOf: ReadonlyMap<number, number>;
  /** título buscado → resultados. */
  byTitle: ReadonlyMap<string, readonly IgdbSearchResult[]>;
}>;

function idMatch(game: EpicFreeGame, answers: EpicIgdbAnswers): number | null {
  const igdbId = epicIdCandidates(game)
    .map((uid) => answers.byUid.get(uid))
    .find((id) => id !== undefined);

  return igdbId === undefined ? null : (answers.baseOf.get(igdbId) ?? null);
}

/** Por título, solo una única clave idéntica: nunca se avisa de un juego equivocado. */
function titleMatch(game: EpicFreeGame, answers: EpicIgdbAnswers): number | null {
  const title = epicSearchTitle(game.title);
  const match = matchByTitle({ titles: [title], year: null }, answers.byTitle.get(title) ?? []);
  return match.kind === "matched" ? match.result.baseIgdbId : null;
}

/** El juego base de IGDB de cada gratis: primero por ID y, si no, por título sin la edición. */
export function resolveEpicFreeGames(freeGames: readonly EpicFreeGame[], answers: EpicIgdbAnswers): readonly ResolvedEpicFreeGame[] {
  return freeGames.map((game) => ({ ...game, igdbId: idMatch(game, answers) ?? titleMatch(game, answers) }));
}

/**
 * El último día en que se puede reclamar, en la zona de la app: el `endsAt` de las 15 UTC del jueves es el jueves.
 * Si termina a medianoche en punto, el último día es el anterior.
 */
export function lastFreeDay(endsAt: string): string {
  return appDateOf(new Date(Date.parse(endsAt) - ONE_MS));
}

/** Lo que hace falta de un juego de la biblioteca para saber si avisar. */
export type WishedGameCandidate = Readonly<{
  id: string;
  title: string;
  igdbId: number | null;
  status: Pick<Status, "systemKey">;
  copies: readonly Pick<Copy, "kind" | "lostAt">[];
}>;

export type EpicFreeNotice = Readonly<{
  kind: "epic_free";
  key: string;
  gameId: string;
  title: string;
  lastDay: string;
  storeUrl: string;
}>;

const WISHED_KEYS: readonly (string | null)[] = [WISHLIST_KEY, BACKLOG_KEY];

function isWished(game: WishedGameCandidate): boolean {
  return WISHED_KEYS.includes(game.status.systemKey) && !isOwned(game.copies);
}

/** Por id base de IGDB; un juego cargado a mano, sin IGDB, por su título normalizado. */
function isSameGame(game: WishedGameCandidate, free: ResolvedEpicFreeGame): boolean {
  if (game.igdbId !== null) {
    return free.igdbId !== null && game.igdbId === free.igdbId;
  }

  return normalizeText(game.title) === normalizeText(free.title);
}

/**
 * Los juegos en «Quiero jugarlo» o «Backlog» sin copia propia vigente que están gratis: una Familia o una
 * Suscripción no cuentan como propias (spec «Juegos deseados gratis en Epic»). Uno por promoción.
 */
export function epicFreeNotices(
  freeGames: readonly ResolvedEpicFreeGame[],
  games: readonly WishedGameCandidate[],
  settings: Pick<NoticeSettings, "notifyEpicFree">,
  alreadySent: ReadonlySet<string>,
): readonly EpicFreeNotice[] {
  if (!settings.notifyEpicFree) {
    return [];
  }

  const wished = games.filter(isWished);

  return freeGames.flatMap((free) => {
    const sent = alreadySent.has(sentKey("epic_free", free.key));
    const game = sent ? undefined : wished.find((candidate) => isSameGame(candidate, free));
    return game
      ? [{ kind: "epic_free" as const, key: free.key, gameId: game.id, title: game.title, lastDay: lastFreeDay(free.endsAt), storeUrl: free.storeUrl }]
      : [];
  });
}
