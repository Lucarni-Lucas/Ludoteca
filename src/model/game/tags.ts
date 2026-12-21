import { TagRequiredError, TagTooLongError, TooManyTagsError } from "./errors";
import { normalizeText } from "./normalize-text";
import { compareText } from "./sort";

export const MAX_TAG_LENGTH = 40;
export const MAX_TAGS_PER_GAME = 20;
export const MAX_TAG_SUGGESTIONS = 5;

const SPACES = / +/g;

/** Sin espacios en los bordes ni repetidos, de 1 a 40 caracteres. */
export function normalizeTag(name: string): string {
  const tag = name.trim().replaceAll(SPACES, " ");

  if (tag === "") {
    throw new TagRequiredError();
  }

  if (tag.length > MAX_TAG_LENGTH) {
    throw new TagTooLongError({ max: MAX_TAG_LENGTH });
  }

  return tag;
}

function sameTag(a: string, b: string): boolean {
  return normalizeText(a) === normalizeText(b);
}

/**
 * Las etiquetas del juego con una más. Si el usuario ya usa una igual sin distinguir mayúsculas ni acentos, toma
 * esa escritura («narrativo» queda «Narrativo»); si el juego ya la tiene, no cambia nada (`07` design.md §10).
 */
export function addTag(gameTags: readonly string[], usedTags: readonly string[], name: string): readonly string[] {
  const tag = normalizeTag(name);
  const spelled = usedTags.find((used) => sameTag(used, tag)) ?? tag;

  if (gameTags.some((own) => sameTag(own, spelled))) {
    return gameTags;
  }

  if (gameTags.length >= MAX_TAGS_PER_GAME) {
    throw new TooManyTagsError({ max: MAX_TAGS_PER_GAME });
  }

  return [...gameTags, spelled];
}

export function removeTag(gameTags: readonly string[], name: string): readonly string[] {
  return gameTags.filter((tag) => !sameTag(tag, name));
}

/** Las etiquetas de todos los juegos, sin repetir y en orden alfabético: una que ya no usa nadie deja de existir sola. */
export function usedTags(games: readonly Readonly<{ tags?: readonly string[] }>[]): readonly string[] {
  const found: string[] = [];

  for (const tag of games.flatMap((game) => game.tags ?? [])) {
    if (!found.some((other) => sameTag(other, tag))) {
      found.push(tag);
    }
  }

  return found.toSorted((a, b) => compareText(normalizeText(a), normalizeText(b)));
}

/** Primero las que empiezan igual y después las que contienen el texto, sin las que el juego ya tiene; hasta 5. */
export function suggestTags(used: readonly string[], gameTags: readonly string[], text: string): readonly string[] {
  const wanted = normalizeText(text);

  if (wanted === "") {
    return [];
  }

  const available = used.filter((tag) => !gameTags.some((own) => sameTag(own, tag)));
  const starting = available.filter((tag) => normalizeText(tag).startsWith(wanted));
  const containing = available.filter((tag) => !starting.includes(tag) && normalizeText(tag).includes(wanted));
  return [...starting, ...containing].slice(0, MAX_TAG_SUGGESTIONS);
}
