import type { Locale } from "@/model/account/locale";
import { type LocaleChange, localeChange, type Preferences, preferencesOf, type UserSettings } from "@/model/account/settings";

type UserSettingsStore = Readonly<{
  findByUser(userId: string): Promise<UserSettings | null>;
  saveLocale(userId: string, locale: Locale): Promise<void>;
}>;

type SettingsServiceDependencies = Readonly<{
  settingsRepo: UserSettingsStore;
}>;

export type SettingsService = Readonly<{
  /** El idioma elegido en la cuenta, o vacío si nunca eligió. */
  getLocale(userId: string): Promise<Locale | null>;
  /** `shown` es el idioma en el que el usuario ve la app ahora, elegido o del navegador. */
  chooseLocale(userId: string, chosen: Locale, shown: Locale): Promise<LocaleChange>;
}>;

export function createSettingsService({ settingsRepo }: SettingsServiceDependencies): SettingsService {
  return {
    async getLocale(userId) {
      const settings = await settingsRepo.findByUser(userId);
      return settings?.locale ?? null;
    },

    async chooseLocale(userId, chosen, shown) {
      // Se guarda aunque ya se viera en ese idioma: así vale también en los otros dispositivos.
      await settingsRepo.saveLocale(userId, chosen);
      return localeChange(shown, chosen);
    },
  };
}

type PreferencesServiceDependencies = Readonly<{
  settingsRepo: Readonly<{
    findByUser(userId: string): Promise<UserSettings | null>;
    saveShowScoreLabel(userId: string, on: boolean): Promise<void>;
  }>;
}>;

export type PreferencesService = Readonly<{
  getPreferences(userId: string): Promise<Preferences>;
  setShowScoreLabel(userId: string, on: boolean): Promise<void>;
}>;

/**
 * Las preferencias de la interfaz, como «Mostrar etiqueta del puntaje» (`07` design.md §11). Va aparte de
 * `createSettingsService` para no cambiar las dependencias que ya usan sus tests.
 */
export function createPreferencesService({ settingsRepo }: PreferencesServiceDependencies): PreferencesService {
  return {
    async getPreferences(userId) {
      return preferencesOf(await settingsRepo.findByUser(userId));
    },

    setShowScoreLabel(userId, on) {
      return settingsRepo.saveShowScoreLabel(userId, on);
    },
  };
}
