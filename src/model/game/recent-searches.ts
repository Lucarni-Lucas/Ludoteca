import { MIN_CHECK_QUERY_LENGTH } from "./check-search";
import { normalizeText } from "./normalize-text";

export const MAX_RECENT_SEARCHES = 4;

/** Escribir despacio guarda «fros» y después «frostpunk»: una continúa a la otra y queda solo la última. */
function continues(a: string, b: string): boolean {
  const left = normalizeText(a);
  const right = normalizeText(b);
  return left.startsWith(right) || right.startsWith(left);
}

/** La nueva va primero, sin repetidas (sin mayúsculas ni acentos) y sin pasar de 4. */
export function addRecentSearch(list: readonly string[], query: string): readonly string[] {
  const text = query.trim();

  if (text.length < MIN_CHECK_QUERY_LENGTH) {
    return list;
  }

  const [last, ...rest] = list;
  const older = last !== undefined && continues(last, text) ? rest : list;
  const normalized = normalizeText(text);
  const others = older.filter((search) => normalizeText(search) !== normalized);

  return [text, ...others].slice(0, MAX_RECENT_SEARCHES);
}
