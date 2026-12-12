import type { Locale } from "./locale";

export type UserSettings = Readonly<{
  /** Vacío mientras el usuario no elija: vale el idioma del navegador. */
  locale: Locale | null;
  /** «Mostrar etiqueta del puntaje»; vacío es apagado, como en las cuentas de siempre (`07` design.md §11). */
  showScoreLabel?: boolean;
}>;

/** Lo que la interfaz necesita de los ajustes de la cuenta. */
export type Preferences = Readonly<{ showScoreLabel: boolean }>;

/** Sin fila de ajustes, todo vale por defecto: la etiqueta del puntaje, apagada. */
export function preferencesOf(settings: UserSettings | null): Preferences {
  return { showScoreLabel: settings?.showScoreLabel === true };
}

export type LocaleChange = "updated" | "unchanged";

/** Elegir el idioma que ya valía no cambia nada, y la pantalla lo dice. */
export function localeChange(current: Locale, chosen: Locale): LocaleChange {
  return current === chosen ? "unchanged" : "updated";
}
