import { eq, inArray } from "drizzle-orm";

import type { Locale } from "@/model/account/locale";
import { DEFAULT_NOTICE_SETTINGS, type NoticeSettings, type UserSettings } from "@/model/account/settings";
import type { Database } from "@/persistence/db";
import { toNoticeSettings, toUserSettings } from "@/persistence/mapper/account/user-settings-mapper";
import { userSettings } from "@/persistence/sql/account/user-settings";

export type UserSettingsRepository = Readonly<{
  findByUser(userId: string): Promise<UserSettings | null>;
  saveLocale(userId: string, locale: Locale): Promise<void>;
  saveShowScoreLabel(userId: string, on: boolean): Promise<void>;
  /** Ajustes › Avisos; sin fila, los de fábrica (`09` design.md §13). */
  findNoticeSettings(userId: string): Promise<NoticeSettings>;
  /** Guarda solo lo que cambia: crea la fila si no existe, sin tocar lo demás. */
  saveNoticeSettings(userId: string, changes: Partial<NoticeSettings>): Promise<void>;
  /** Los ajustes de avisos y el idioma de varios usuarios, para el cron: el que no tiene fila, no aparece. */
  listNoticeSettings(userIds: readonly string[]): Promise<ReadonlyMap<string, NoticeSettingsWithLocale>>;
}>;

export type NoticeSettingsWithLocale = Readonly<{ notices: NoticeSettings; locale: UserSettings["locale"] }>;

export function createUserSettingsRepository(db: Database): UserSettingsRepository {
  return {
    async findByUser(userId) {
      const [row] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
      return row ? toUserSettings(row) : null;
    },

    async saveLocale(userId, locale) {
      // La primera elección crea la fila; las siguientes la actualizan, también si llegan dos a la vez.
      await db
        .insert(userSettings)
        .values({ userId, locale })
        .onConflictDoUpdate({ target: userSettings.userId, set: { locale, updatedAt: new Date() } });
    },

    async findNoticeSettings(userId) {
      const [row] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
      return row ? toNoticeSettings(row) : DEFAULT_NOTICE_SETTINGS;
    },

    async saveNoticeSettings(userId, changes) {
      if (Object.keys(changes).length === 0) {
        return;
      }

      await db
        .insert(userSettings)
        .values({ userId, ...changes })
        .onConflictDoUpdate({ target: userSettings.userId, set: { ...changes, updatedAt: new Date() } });
    },

    async listNoticeSettings(userIds) {
      if (userIds.length === 0) {
        return new Map();
      }

      const rows = await db.select().from(userSettings).where(inArray(userSettings.userId, [...userIds]));
      return new Map(rows.map((row) => [row.userId, { notices: toNoticeSettings(row), locale: row.locale }]));
    },

    async saveShowScoreLabel(userId, on) {
      // Como el idioma: crea la fila si no existe, sin tocar lo demás.
      await db
        .insert(userSettings)
        .values({ userId, showScoreLabel: on })
        .onConflictDoUpdate({ target: userSettings.userId, set: { showScoreLabel: on, updatedAt: new Date() } });
    },
  };
}
