import { expect, type Locator, type Page, test } from "@playwright/test";

import { measureInteractive } from "./support/accessibility.ts";
import { expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";
import { connectSteamWith, newSteamId, setSteamGames } from "./support/steam.ts";

const CIVILIZATION = "Sid Meier's Civilization VI";
const MIN_TOUCH_SIZE = 44;
const es = translator("es");
const en = translator("en");
const WIDE_WIDTH = 1024;

/** «N juegos están dos veces en tu biblioteca» en la PC, «N juegos repetidos» en el celu. */
function summaryText(page: Page, t: typeof es, count: number): string {
  const wide = (page.viewportSize()?.width ?? 0) >= WIDE_WIDTH;
  return t(wide ? "library.duplicates.summary" : "library.duplicates.short", { count });
}

function notice(page: Page, name = es("library.duplicates.label")): Locator {
  return page.getByRole("region", { name });
}

/** La lista: una ventana en la PC y una hoja en el celu. */
function list(page: Page, name = es("library.duplicates.label")): Locator {
  return page.getByRole("dialog", { name });
}

function stopButton(page: Page, title: string): Locator {
  return list(page).getByRole("button", { name: es("library.duplicates.stopLabel", { title }) });
}

function stopAllButton(page: Page): Locator {
  return list(page).getByRole("button", { name: es("library.duplicates.stopAll") });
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
  await notice(page).getByRole("button", { name: es("library.duplicates.showList") }).click();
}

function warningSwitch(page: Page): Locator {
  return page.getByRole("switch", { name: "Avisar si está repetido" });
}

test.describe("Juegos repetidos", () => {
  test("Gratis en Epic y comprado en Steam", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);

    await page.goto("/library");

    await expect(notice(page).getByText(summaryText(page, es, 1))).toBeVisible();
  });

  test("Ver la lista", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);

    await openList(page);

    const copies = list(page).getByRole("list", { name: es("library.duplicates.copies", { title: CIVILIZATION }) });
    await expect(copies.getByRole("listitem")).toHaveText([
      "Epic Games · Gratis · may 2020",
      "Steam · Comprado · ago 2023",
    ]);
    await expect(list(page).getByRole("link", { name: es("library.duplicates.viewLabel", { title: CIVILIZATION }) })).toBeVisible();
    await expect(stopButton(page, CIVILIZATION)).toBeVisible();
    const small = (await measureInteractive(page)).filter((box) => box.height < MIN_TOUCH_SIZE && box.width > 0);
    expect(small.filter(({ label }) => /avisar|Ver/.test(label))).toEqual([]);
  });

  test("Un juego", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);
    await addDuplicated(page, "hades", "Hades");
    await openList(page);

    await stopButton(page, CIVILIZATION).click();

    // La ventana sigue abierta con el que queda, y el aviso se ve por encima.
    await expect(toast(page, es("library.duplicates.stopped", { title: CIVILIZATION }))).toBeVisible();
    await expect(stopButton(page, CIVILIZATION)).toHaveCount(0);
    await expect(stopButton(page, "Hades")).toBeVisible();
    await list(page).getByRole("button", { name: es("common.close") }).click();
    await expect(notice(page).getByText(summaryText(page, es, 1))).toBeVisible();
  });

  test("al resolver el último, la lista se cierra sola", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);
    await openList(page);

    await stopButton(page, CIVILIZATION).click();

    await expect(toast(page, es("library.duplicates.stopped", { title: CIVILIZATION }))).toBeVisible();
    await expect(list(page)).toHaveCount(0);
    await expect(notice(page)).toHaveCount(0);
  });

  test("Aviso en el celu", { tag: "@mobile" }, async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);
    await addDuplicated(page, "hades", "Hades");
    await page.goto("/library");
    const text = notice(page).getByText(es("library.duplicates.short", { count: 2 }));
    const button = notice(page).getByRole("button", { name: es("library.duplicates.showList") });
    await expect(text).toBeVisible();
    const [textBox, buttonBox] = [await text.boundingBox(), await button.boundingBox()];

    await button.click();

    expect(textBox?.y).toBeGreaterThan(buttonBox?.y ?? 0);
    expect(textBox?.y).toBeLessThan((buttonBox?.y ?? 0) + (buttonBox?.height ?? 0));
    await expect(stopButton(page, CIVILIZATION)).toBeVisible();
    await expect(stopButton(page, "Hades")).toBeVisible();
    // Es una hoja: apoyada en el borde de abajo.
    const sheet = await list(page).boundingBox();
    expect((sheet?.y ?? 0) + (sheet?.height ?? 0)).toBeCloseTo(page.viewportSize()?.height ?? 0, 0);
  });

  test("Todos", async ({ page }) => {
    await signInAsNewAccount(page);
    await addDuplicated(page, "sid", CIVILIZATION);
    await addDuplicated(page, "hades", "Hades");
    await openList(page);

    await stopAllButton(page).click();

    await expect(toast(page, es("library.duplicates.stoppedMany", { count: 2 }))).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    await page.reload();
    await expect(notice(page)).toHaveCount(0);
  });

  test("Copia nueva", async ({ page }) => {
    await signInAsNewAccount(page);
    const path = await addDuplicated(page, "sid", CIVILIZATION);
    await openList(page);
    await stopAllButton(page).click();
    await expect(notice(page)).toHaveCount(0);

    await addCopy(page, path, "GOG", "Comprado");

    await page.goto("/library");
    await expect(notice(page).getByText(summaryText(page, es, 1))).toBeVisible();
  });

  test("una compra nueva en Steam de un juego gratis en Epic vuelve a avisar al sincronizar", async ({ page }) => {
    await signInAsNewAccount(page);
    const steamId = newSteamId();
    await connectSteamWith(page, steamId);
    const celeste = await addFromIgdb(page, "cel", "Celeste");
    await addCopy(page, celeste, "Epic Games", "Gratis");
    await addCopy(page, celeste, "itch.io", "Comprado");
    await openList(page);
    await stopAllButton(page).click();
    await expect(notice(page)).toHaveCount(0);
    await setSteamGames(steamId, [
      { appid: 250420, name: "8BitMMO", playtime_forever: 0 },
      { appid: 504230, name: "Celeste", playtime_forever: 0 },
    ]);

    await page.goto("/stores");
    await page.getByRole("button", { name: /Sincronizar/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /.+/ })).toBeVisible();

    await page.goto("/library");
    await expect(notice(page).getByText(summaryText(page, es, 1))).toBeVisible();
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
    await expect(notice(page).getByText(summaryText(page, es, 1))).toBeVisible();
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
    await expect(english.getByText(summaryText(page, en, 1))).toBeVisible();
    await english.getByRole("button", { name: en("library.duplicates.showList") }).click();

    await expect(list(page, en("library.duplicates.label"))).toContainText(en("library.duplicates.hint"));
    await expectNoSpanish(page, "el aviso de repetidos");
    await page.goto(path);
    await expect(page.getByRole("switch", { name: en("game.duplicateWarning.label") })).toBeChecked();
  });
});
