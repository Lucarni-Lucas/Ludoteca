import type { LibraryGame } from "./library-game";
import { normalizeText } from "./normalize-text";
import { compareText } from "./sort";

/** Con menos, «c» encontraría media biblioteca. */
export const MIN_CHECK_QUERY_LENGTH = 2;

export type CheckSearch<T = LibraryGame> =
  | Readonly<{ kind: "tooShort" }>
  | Readonly<{ kind: "results"; results: readonly T[] }>;

type SearchableGame = Pick<LibraryGame, "title" | "alternativeNames">;

/** Quien escribe «civ» busca Civilization VI antes que «Sid Meier's Civilization». */
const MATCH_RANKS = { startsWith: 0, contains: 1, alternativeName: 2 } as const;

type MatchRank = (typeof MATCH_RANKS)[keyof typeof MATCH_RANKS];

function matchRank(game: SearchableGame, query: string): MatchRank | null {
  const title = normalizeText(game.title);

  if (title.startsWith(query)) {
    return MATCH_RANKS.startsWith;
  }

  if (title.includes(query)) {
    return MATCH_RANKS.contains;
  }

  const byAlternative = (game.alternativeNames ?? []).some((name) => normalizeText(name).includes(query));
  return byAlternative ? MATCH_RANKS.alternativeName : null;
}

/** Busca en toda la biblioteca, ocultos y sin copias vigentes incluidos, por el título y los nombres alternativos. */
export function searchLibrary<T extends SearchableGame>(games: readonly T[], text: string): CheckSearch<T> {
  const query = normalizeText(text);

  if (query.length < MIN_CHECK_QUERY_LENGTH) {
    return { kind: "tooShort" };
  }

  const matches = games.flatMap((game) => {
    const rank = matchRank(game, query);
    return rank === null ? [] : [{ game, rank }];
  });

  const results = matches
    .toSorted((a, b) => a.rank - b.rank || compareText(normalizeText(a.game.title), normalizeText(b.game.title)))
    .map(({ game }) => game);

  return { kind: "results", results };
}
