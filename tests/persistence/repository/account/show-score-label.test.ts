import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createUserSettingsRepository,
  type UserSettingsRepository,
} from "@/persistence/repository/account/user-settings-repository";
import { createPreferencesService } from "@/service/account/settings-service";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";

describe("«Mostrar etiqueta del puntaje» en la cuenta", () => {
  let database: TestDatabase;
  let repository: UserSettingsRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    repository = createUserSettingsRepository(database.db);
  });

  afterEach(async () => {
    await database.client.close();
  });

  it("Usuario nuevo: sin fila está apagado", async () => {
    const service = createPreferencesService({ settingsRepo: repository });

    const preferences = await service.getPreferences(USER_A);

    expect(preferences).toEqual({ showScoreLabel: false });
  });

  it("prender crea la fila y apagar la actualiza", async () => {
    await repository.saveShowScoreLabel(USER_A, true);
    const on = await repository.findByUser(USER_A);

    await repository.saveShowScoreLabel(USER_A, false);

    expect(on).toEqual({ locale: null, showScoreLabel: true });
    expect(await repository.findByUser(USER_A)).toEqual({ locale: null });
  });

  it("guardar el idioma no la apaga, ni prenderla cambia el idioma", async () => {
    await repository.saveLocale(USER_A, "en");
    await repository.saveShowScoreLabel(USER_A, true);

    await repository.saveLocale(USER_A, "es");

    expect(await repository.findByUser(USER_A)).toEqual({ locale: "es", showScoreLabel: true });
  });

  it("el usuario A no ve ni cambia nada del B", async () => {
    await repository.saveShowScoreLabel(USER_B, true);

    await repository.saveShowScoreLabel(USER_A, false);

    expect(await repository.findByUser(USER_B)).toEqual({ locale: null, showScoreLabel: true });
    expect(await repository.findByUser(USER_A)).toEqual({ locale: null });
  });
});
