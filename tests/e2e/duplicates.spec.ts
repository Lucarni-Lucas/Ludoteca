import { expect, type Locator, type Page, test } from "@playwright/test";

import { measureInteractive } from "./support/accessibility.ts";
import { expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";
import { connectSteamWith, newSteamId, setSteamGames } from "./support/steam.ts";

const CIVILIZATION = "Sid Meier's Civilization VI";
const MIN_TOUCH_SIZE = 44;
const en = translator("en");

function notice(page: Page, name = "Juegos repetidos"): Locator {
  return page.getByRole("region", { name });
}

function toast(page: Page, text: string): Locator {
  return page.getByRole("status").filter({ hasText: text });
}

/** Un juego con dos copias propias: gratis en Epic y comprado en Steam. */
async function addDuplicated(page: Page, query: string, title: string): Promise<string> {
  const path = await addFromIgdb(page, query, title);
  await addCopy(page, path, "Epic Games", "Gratis", "2020-05-14");
  await addCopy(page, path, "Steam", "Comprado", "2023-08-10");
  return path;
}

async function openList(page: Page): Promise<void> {
  await page.goto("/library");
  await notice(page).getByRole("button", { name: "Ver cuáles" }).click();
}

function warningSwitch(page: Page): Locator {
  return page.getByRole("switch", { name: "Avisar si está repetido" });
}

test.describe("Juegos repetidos", () => {
  test("Gratis en Epic y comprado en Steam", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);

    await page.goto("/library");

    await expect(notice(page)).toContainText("1 juego está dos veces en tu biblioteca");
  });

  test("Ver la lista", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);

    await openList(page);

    await expect(notice(page).getByRole("list", { name: `Copias de ${CIVILIZATION}` }).getByRole("listitem")).toHaveText([
      "Epic Games · Gratis · may 2020",
      "Steam · Comprado · ago 2023",
    ]);
    await expect(notice(page).getByRole("link", { name: `Ver el juego ${CIVILIZATION}` })).toBeVisible();
    await expect(notice(page).getByRole("button", { name: `No avisar más por ${CIVILIZATION}` })).toBeVisible();
    const small = (await measureInteractive(page)).filter((box) => box.height < MIN_TOUCH_SIZE && box.width > 0);
    expect(small.filter(({ label }) => /avisar|Ver/.test(label))).toEqual([]);
  });

  test("Un juego", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);
    await addDuplicated(page, "hades", "Hades");
    await openList(page);

    await notice(page).getByRole("button", { name: `No avisar más por ${CIVILIZATION}` }).click();

    await expect(toast(page, `No te avisamos más por ${CIVILIZATION}.`)).toBeVisible();
    await expect(notice(page)).toContainText("1 juego está dos veces en tu biblioteca");
    await expect(notice(page).getByText(CIVILIZATION)).toHaveCount(0);
  });

  test("Todos", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);
    await addDuplicated(page, "hades", "Hades");
    await openList(page);

    await notice(page).getByRole("button", { name: "No avisar por ninguno" }).click();

    await expect(toast(page, "No te avisamos más por estos 2 juegos.")).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    await page.reload();
    await expect(notice(page)).toHaveCount(0);
  });

  test("Copia nueva", async ({ page }) => {
    await signInAsNewAccount(page);
    const path = await addDuplicated(page, "sid", CIVILIZATION);
    await openList(page);
    await notice(page).getByRole("button", { name: "No avisar por ninguno" }).click();
    await expect(notice(page)).toHaveCount(0);

    await addCopy(page, path, "GOG", "Comprado");

    await page.goto("/library");
    await expect(notice(page)).toContainText("1 juego está dos veces en tu biblioteca");
  });

  test("una compra nueva en Steam de un juego gratis en Epic vuelve a avisar al sincronizar", async ({ page }) => {
    await signInAsNewAccount(page);
    const steamId = newSteamId();
    await connectSteamWith(page, steamId);
    const celeste = await addFromIgdb(page, "cel", "Celeste");
    await addCopy(page, celeste, "Epic Games", "Gratis");
    await addCopy(page, celeste, "itch.io", "Comprado");
    await openList(page);
    await notice(page).getByRole("button", { name: "No avisar por ninguno" }).click();
    await expect(notice(page)).toHaveCount(0);
    await setSteamGames(steamId, [
      { appid: 250420, name: "8BitMMO", playtime_forever: 0 },
      { appid: 504230, name: "Celeste", playtime_forever: 0 },
    ]);

    await page.goto("/stores");
    await page.getByRole("button", { name: /Sincronizar/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /.+/ })).toBeVisible();

    await page.goto("/library");
    await expect(notice(page)).toContainText("1 juego está dos veces en tu biblioteca");
  });

  test("Aviso apagado", async ({ page }) => {
    await signInAsNewAccount(page);
    const path = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, path, "Steam", "Comprado");
    await addCopy(page, path, "Nintendo Switch", "Físico");

    await warningSwitch(page).click();
    await expect(warningSwitch(page)).not.toBeChecked();

    await page.goto("/library");
    await expect(notice(page)).toHaveCount(0);
  });

  test("Volver a prender", async ({ page }) => {
    await signInAsNewAccount(page);
    const path = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, path, "Steam", "Comprado");
    await addCopy(page, path, "Nintendo Switch", "Físico");
    await warningSwitch(page).click();
    await expect(warningSwitch(page)).not.toBeChecked();
    await page.reload();

    await warningSwitch(page).click();

    await expect(warningSwitch(page)).toBeChecked();
    await page.goto("/library");
    await expect(notice(page)).toContainText("1 juego está dos veces en tu biblioteca");
  });

  test("Copias que no son propias", async ({ page }) => {
    await signInAsNewAccount(page);
    const path = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, path, "Steam", "Comprado");
    await addCopy(page, path, "Game Pass", "Suscripción");

    await page.goto("/library");

    await expect(page.getByRole("article").filter({ hasText: "Hades" })).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
  });
});

test.describe("Juegos repetidos en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("el aviso y el interruptor en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    const path = await addDuplicated(page, "sid", CIVILIZATION);
    await switchToEnglish(page);

    await page.goto("/library");
    const english = notice(page, en("library.duplicates.label"));
    await english.getByRole("button", { name: en("library.duplicates.showList") }).click();

    await expect(english).toContainText(en("library.duplicates.summary", { count: 1 }));
    await expectNoSpanish(page, "el aviso de repetidos");
    await page.goto(path);
    await expect(page.getByRole("switch", { name: en("game.duplicateWarning.label") })).toBeChecked();
  });
});
