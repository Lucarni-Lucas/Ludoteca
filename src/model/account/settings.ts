import { NoticeDaysOutOfRangeError } from "./errors";
import type { Locale } from "./locale";

export type UserSettings = Readonly<{
  /** Vacío mientras el usuario no elija: vale el idioma del navegador. */
  locale: Locale | null;
  /** «Mostrar etiqueta del puntaje»; vacío es apagado, como en las cuentas de siempre (`07` design.md §11). */
  showScoreLabel?: boolean;
}>;

/** Los valores de fábrica de Ajustes › Avisos (spec «Configuración de avisos», «Interruptores de avisos»). */
export const DEFAULT_CHARGE_NOTICE_DAYS = 3;
export const DEFAULT_EXPIRY_NOTICE_DAYS = 7;
export const DEFAULT_WARN_BEFORE_ADDING_OWNED = false;
export const DEFAULT_NOTIFY_EPIC_FREE = true;

export const MIN_NOTICE_DAYS = 0;
export const MAX_NOTICE_DAYS = 60;

/** Ajustes › Avisos: cuántos días antes avisar y qué avisos están prendidos. */
export type NoticeSettings = Readonly<{
  chargeNoticeDays: number;
  expiryNoticeDays: number;
  warnBeforeAddingOwned: boolean;
  notifyEpicFree: boolean;
}>;

/** Sin fila de ajustes, los de fábrica (spec «Usuario nuevo»). */
export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  chargeNoticeDays: DEFAULT_CHARGE_NOTICE_DAYS,
  expiryNoticeDays: DEFAULT_EXPIRY_NOTICE_DAYS,
  warnBeforeAddingOwned: DEFAULT_WARN_BEFORE_ADDING_OWNED,
  notifyEpicFree: DEFAULT_NOTIFY_EPIC_FREE,
};

/** Los interruptores de «Qué te avisamos»; «Bajadas de precio» todavía no existe. */
export const NOTICE_TOGGLES = ["warnBeforeAddingOwned", "notifyEpicFree"] as const;

export type NoticeToggle = (typeof NOTICE_TOGGLES)[number];

export const NOTICE_DAY_FIELDS = ["chargeNoticeDays", "expiryNoticeDays"] as const;

export type NoticeDayField = (typeof NOTICE_DAY_FIELDS)[number];

/** Sin fila, los de fábrica: la fila no se crea al ingresar. */
export function noticeSettingsOf(settings: NoticeSettings | null): NoticeSettings {
  return settings ?? DEFAULT_NOTICE_SETTINGS;
}

/** De 0 («el mismo día») a 60, enteros. */
export function validateNoticeDays(days: number): number {
  if (!Number.isInteger(days) || days < MIN_NOTICE_DAYS || days > MAX_NOTICE_DAYS) {
    throw new NoticeDaysOutOfRangeError(MIN_NOTICE_DAYS, MAX_NOTICE_DAYS);
  }

  return days;
}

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
