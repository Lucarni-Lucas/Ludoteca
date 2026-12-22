import { effectiveCover, type LibraryGame } from "../game/library-game";
import { normalizeText } from "../game/normalize-text";
import { compareText } from "../game/sort";
import { type Copy, type CopyKind, isLost, isOwnCopyKind } from "./copy";

/** Dos copias propias vigentes ya son un duplicado: comprar dos veces lo mismo. */
const MIN_DUPLICATE_COPIES = 2;

type DuplicateCandidate = Pick<LibraryGame, "copies" | "warnDuplicate">;

function currentOwnCopies(copies: readonly Copy[]): readonly Copy[] {
  return copies.filter((copy) => !isLost(copy) && isOwnCopyKind(copy.kind));
}

/** Vacío en `warnDuplicate` es prendido. */
export function isDuplicate(game: DuplicateCandidate): boolean {
  return game.warnDuplicate !== false && currentOwnCopies(game.copies).length >= MIN_DUPLICATE_COPIES;
}

export type DuplicateGame = Readonly<{ id: string; title: string; coverUrl?: string; copies: readonly Copy[] }>;

/** Lo que muestra el aviso de la biblioteca: un juego oculto no aparece en la biblioteca, así que tampoco ahí. */
export function listDuplicates(games: readonly LibraryGame[]): readonly DuplicateGame[] {
  return games
    .filter((game) => !game.hidden && isDuplicate(game))
    .toSorted((a, b) => compareText(normalizeText(a.title), normalizeText(b.title)))
    .map((game) => ({
      id: game.id,
      title: game.title,
      coverUrl: effectiveCover(game) ?? undefined,
      copies: currentOwnCopies(game.copies),
    }));
}

export type AddedCopy = Readonly<{ libraryGameId: string; kind: CopyKind }>;

/** Los juegos que vuelven a avisar: los que acaban de recibir una copia propia, venga de donde venga. */
export function rearmedGameIds(addedCopies: readonly AddedCopy[]): readonly string[] {
  const ids = addedCopies.filter((copy) => isOwnCopyKind(copy.kind)).map((copy) => copy.libraryGameId);
  return [...new Set(ids)];
}
