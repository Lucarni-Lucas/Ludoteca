import { type CopyKind, type LostMark, markCopyLost } from "@/model/copy/copy";

/** Cuántos juegos nombra el panel; los demás se cuentan («y 2 más»). */
export const FAMILY_NAMES_SHOWN = 3;

/** Una copia de Steam con el título de su juego, para el panel de la familia. */
export type FamilyCopyRef = Readonly<{
  copyId: string;
  libraryGameId: string;
  title: string;
  kind: CopyKind;
  lostAt: string | null;
}>;

export type FamilySummary = Readonly<{
  games: number;
  /** Los primeros `FAMILY_NAMES_SHOWN`, en orden alfabético. */
  shownTitles: readonly string[];
  moreCount: number;
}>;

export type FamilyExitPlan = Readonly<{
  copyIds: readonly string[];
  titles: readonly string[];
  mark: LostMark;
}>;

function currentFamilyCopies(copies: readonly FamilyCopyRef[]): readonly FamilyCopyRef[] {
  return copies.filter((copy) => copy.kind === "family" && copy.lostAt === null);
}

function titlesOf(copies: readonly FamilyCopyRef[]): readonly string[] {
  const byGame = new Map(copies.map((copy) => [copy.libraryGameId, copy.title]));
  return [...byGame.values()].toSorted((a, b) => a.localeCompare(b));
}

/** Los juegos prestados por la familia de Steam: copias Familia vigentes, contadas por juego. */
export function familySummary(steamCopies: readonly FamilyCopyRef[]): FamilySummary {
  const titles = titlesOf(currentFamilyCopies(steamCopies));

  return {
    games: titles.length,
    shownTitles: titles.slice(0, FAMILY_NAMES_SHOWN),
    moreCount: Math.max(titles.length - FAMILY_NAMES_SHOWN, 0),
  };
}

/**
 * «Salí de la familia»: todas las copias Familia vigentes de Steam pasan a «Ya no lo tengo» con su motivo. Solo
 * se marcan las copias; el puntaje, las horas y el diario son del juego (`decisiones.md` §4, regla 3).
 */
export function planFamilyExit(steamCopies: readonly FamilyCopyRef[], today: string): FamilyExitPlan {
  const leaving = currentFamilyCopies(steamCopies);

  return {
    copyIds: leaving.map((copy) => copy.copyId),
    titles: titlesOf(leaving),
    mark: markCopyLost(today, "left_family"),
  };
}
