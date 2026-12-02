import { normalizeText } from "@/model/game/normalize-text";
import { InvalidStoreNameError } from "@/model/store/errors";

export const KNOWN_STORE_NAMES = [
  "Steam",
  "Epic Games",
  "GOG",
  "Microsoft Store",
  "Game Pass",
  "Nintendo Switch",
  "itch.io",
  "PlayStation",
  "EA app",
  "Ubisoft Connect",
  "Battle.net",
  "Amazon Games",
] as const;

/** Los slugs de las tiendas conocidas con reglas propias al importar (`drizzle/0003`). */
export const STEAM_SLUG = "steam";
export const EPIC_GAMES_SLUG = "epic-games";
export const GOG_SLUG = "gog";
/** Game Pass es una suscripción: no aparece en Tiendas (`05` design.md §12). */
export const GAME_PASS_SLUG = "game-pass";

export type Store = Readonly<{
  id: string;
  name: string;
  slug: string;
}>;

const NOT_ALPHANUMERIC = /[^a-z0-9]+/;

export function storeSlug(name: string): string {
  return normalizeText(name).split(NOT_ALPHANUMERIC).filter(Boolean).join("-");
}

export function assertValidStoreName(name: string): void {
  if (storeSlug(name) === "") {
    throw new InvalidStoreNameError();
  }
}

/** Quien escribe «steam» a mano está hablando de Steam: no se crea otra tienda. */
export function findStoreByName(stores: readonly Store[], name: string): Store | undefined {
  const slug = storeSlug(name);
  return stores.find((store) => store.slug === slug);
}
