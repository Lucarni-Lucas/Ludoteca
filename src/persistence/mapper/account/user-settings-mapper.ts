import type { NoticeSettings, UserSettings } from "@/model/account/settings";
import type { userSettings } from "@/persistence/sql/account/user-settings";

export function toUserSettings(row: typeof userSettings.$inferSelect): UserSettings {
  // Apagado es lo de siempre: solo aparece si el usuario la prendió.
  return { locale: row.locale, ...(row.showScoreLabel ? { showScoreLabel: true } : {}) };
}

export function toNoticeSettings(row: typeof userSettings.$inferSelect): NoticeSettings {
  return {
    chargeNoticeDays: row.chargeNoticeDays,
    expiryNoticeDays: row.expiryNoticeDays,
    warnBeforeAddingOwned: row.warnBeforeAddingOwned,
    notifyEpicFree: row.notifyEpicFree,
  };
}
