import { getDatabase } from "@/persistence/db";
import { createAllowedEmailRepository } from "@/persistence/repository/account/allowed-email-repository";
import { createUserSettingsRepository } from "@/persistence/repository/account/user-settings-repository";
import { type AccountService, createAccountService } from "@/service/account/account-service";
import {
  createNoticeSettingsService,
  createPreferencesService,
  createSettingsService,
  type NoticeSettingsService,
  type PreferencesService,
  type SettingsService,
} from "@/service/account/settings-service";

let accountService: AccountService | undefined;
let settingsService: SettingsService | undefined;
let preferencesService: PreferencesService | undefined;
let noticeSettingsService: NoticeSettingsService | undefined;

/** Se arma al primer uso para que `next build` no necesite la conexión a la base. */
export function getAccountService(): AccountService {
  accountService ??= createAccountService({
    allowedEmailRepo: createAllowedEmailRepository(getDatabase()),
  });
  return accountService;
}

export function getSettingsService(): SettingsService {
  settingsService ??= createSettingsService({ settingsRepo: createUserSettingsRepository(getDatabase()) });
  return settingsService;
}

export function getPreferencesService(): PreferencesService {
  preferencesService ??= createPreferencesService({ settingsRepo: createUserSettingsRepository(getDatabase()) });
  return preferencesService;
}

export function getNoticeSettingsService(): NoticeSettingsService {
  noticeSettingsService ??= createNoticeSettingsService({ settingsRepo: createUserSettingsRepository(getDatabase()) });
  return noticeSettingsService;
}
