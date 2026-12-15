import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_NOTICE_SETTINGS } from "@/model/account/settings";
import {
  createUserSettingsRepository,
  type UserSettingsRepository,
} from "@/persistence/repository/account/user-settings-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";

describe("ajustes de avisos en el repositorio", () => {
  let database: TestDatabase;
  let settings: UserSettingsRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    settings = createUserSettingsRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("sin fila da los valores de fábrica", async () => {
    const userId = USER_A;

    const notices = await settings.findNoticeSettings(userId);

    expect(notices).toEqual(DEFAULT_NOTICE_SETTINGS);
  });

  it("guardar crea la fila con lo que cambió y el resto de fábrica", async () => {
    await settings.saveNoticeSettings(USER_A, { chargeNoticeDays: 5 });

    const notices = await settings.findNoticeSettings(USER_A);

    expect(notices).toEqual({ ...DEFAULT_NOTICE_SETTINGS, chargeNoticeDays: 5 });
  });

  it("guardar de nuevo actualiza sin tocar el idioma ni lo demás", async () => {
    await settings.saveLocale(USER_A, "en");
    await settings.saveNoticeSettings(USER_A, { chargeNoticeDays: 5 });

    await settings.saveNoticeSettings(USER_A, { warnBeforeAddingOwned: true });

    expect(await settings.findNoticeSettings(USER_A)).toEqual({
      ...DEFAULT_NOTICE_SETTINGS,
      chargeNoticeDays: 5,
      warnBeforeAddingOwned: true,
    });
    expect((await settings.findByUser(USER_A))?.locale).toBe("en");
  });

  it("lista los ajustes y el idioma de varios usuarios para el cron", async () => {
    await settings.saveNoticeSettings(USER_A, { notifyEpicFree: false });
    await settings.saveLocale(USER_B, "en");

    const listed = await settings.listNoticeSettings([USER_A, USER_B]);

    expect(listed.get(USER_A)).toEqual({ notices: { ...DEFAULT_NOTICE_SETTINGS, notifyEpicFree: false }, locale: null });
    expect(listed.get(USER_B)).toEqual({ notices: DEFAULT_NOTICE_SETTINGS, locale: "en" });
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    await settings.saveNoticeSettings(USER_B, { expiryNoticeDays: 10 });

    await settings.saveNoticeSettings(USER_A, { expiryNoticeDays: 2 });

    expect(await settings.findNoticeSettings(USER_B)).toMatchObject({ expiryNoticeDays: 10 });
    expect(await settings.findNoticeSettings(USER_A)).toMatchObject({ expiryNoticeDays: 2 });
  });
});
