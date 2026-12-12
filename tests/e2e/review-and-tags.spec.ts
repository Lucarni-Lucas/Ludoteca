import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addFromIgdb, addManualGame, gameCard, openIgdbForm, saveIgdbForm } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const en = translator("en");

function toast(page: Page, text: string): Locator {
  return page.getByRole("status").filter({ hasText: text });
}

function gameTags(page: Page): Locator {
  return page.getByRole("list", { name: "Etiquetas", exact: true });
}

async function addTag(page: Page, name: string): Promise<void> {
  const field = page.getByRole("textbox", { name: "Etiqueta nueva" });

  if (!(await field.isVisible())) {
    await page.getByRole("button", { name: "Etiqueta", exact: true }).click();
  }

  await field.fill(name);
  await field.press("Enter");
  await expect(gameTags(page).getByText(name, { exact: true })).toBeVisible();
}

async function addWithStatus(page: Page, query: string, title: string, status: string): Promise<string> {
  const dialog = await openIgdbForm(page, query, title);
  await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: status });
  return saveIgdbForm(page, dialog, title);
}

/** Los filtros: en PC están a la vista; en el celu, en la ventana «Filtros». */
async function openFilters(page: Page): Promise<Page | Locator> {
  const isNarrow = (page.viewportSize()?.width ?? 0) < 1024;

  if (!isNarrow) {
    return page;
  }

  await page.getByRole("button", { name: "Filtros" }).click();
  return page.getByRole("dialog", { name: "Filtros" });
}

test.describe("reseña", () => {
  test("Escribir la reseña", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto(gamePath);

    await page.getByRole("textbox", { name: "Tu reseña" }).fill("Una joya del género.");
    await page.getByRole("button", { name: "Guardar reseña" }).click();

    await expect(toast(page, "Reseña guardada")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Tu reseña" })).toHaveValue("Una joya del género.");
  });
});

test.describe("etiquetas", () => {
  test("Etiqueta nueva", async ({ page }) => {
    await signInAsNewAccount(page);
    await addManualGame(page, "Sea of Thieves");

    await addTag(page, "Para jugar con amigos");

    await page.reload();
    await expect(gameTags(page).getByText("Para jugar con amigos", { exact: true })).toBeVisible();
  });

  test("Sugerencia", async ({ page }) => {
    await signInAsNewAccount(page);
    await addManualGame(page, "Sea of Thieves");
    await addTag(page, "Para jugar con amigos");
    await addManualGame(page, "Overcooked");

    await page.getByRole("button", { name: "Etiqueta", exact: true }).click();
    await page.getByRole("textbox", { name: "Etiqueta nueva" }).fill("Para");

    const suggestions = page.getByRole("list", { name: "Etiquetas que ya usás" });
    await suggestions.getByRole("button", { name: "Para jugar con amigos" }).click();
    await expect(gameTags(page).getByText("Para jugar con amigos", { exact: true })).toBeVisible();
  });

  test("Última etiqueta", async ({ page }) => {
    await signInAsNewAccount(page);
    await addManualGame(page, "Disco Elysium");
    await addTag(page, "Narrativo");

    await page.getByRole("button", { name: "Quitar etiqueta Narrativo" }).click();
    await expect(gameTags(page).getByText("Narrativo", { exact: true })).toHaveCount(0);

    await addManualGame(page, "Outer Wilds");
    await page.getByRole("button", { name: "Etiqueta", exact: true }).click();
    await page.getByRole("textbox", { name: "Etiqueta nueva" }).fill("Narr");
    await expect(page.getByRole("list", { name: "Etiquetas que ya usás" })).toHaveCount(0);
  });

  test("Una etiqueta", async ({ page }) => {
    await signInAsNewAccount(page);
    await addManualGame(page, "Sea of Thieves");
    await addTag(page, "Para jugar con amigos");
    await addManualGame(page, "Celeste a mano");
    await page.goto("/library");
    const filters = await openFilters(page);

    await filters.getByRole("button", { name: /^Para jugar con amigos 1$/ }).click();

    await expect(page).toHaveURL(/etiqueta=Para\+jugar\+con\+amigos/);
    await page.goto(page.url());
    await expect(gameCard(page, "Sea of Thieves")).toBeVisible();
    await expect(gameCard(page, "Celeste a mano")).toHaveCount(0);
  });

  test("Combinada con el estado", { tag: "@desktop" }, async ({ page }) => {
    await signInAsNewAccount(page);
    const disco = await addWithStatus(page, "disco", "Disco Elysium", "Backlog");
    const outer = await addWithStatus(page, "outer", "Outer Wilds", "Jugando");
    for (const gamePath of [disco, outer]) {
      await page.goto(gamePath);
      await addTag(page, "Narrativo");
    }
    await page.goto("/library");

    await page.getByRole("button", { name: /^Narrativo 2$/ }).click();
    await page.getByRole("button", { name: "Sin empezar", exact: true }).click();

    await expect(gameCard(page, "Disco Elysium")).toBeVisible();
    await expect(gameCard(page, "Outer Wilds")).toHaveCount(0);
  });

  test("Sin etiquetas", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await page.goto("/library");

    const filters = await openFilters(page);

    await expect(filters.getByRole("heading", { name: "Etiquetas" })).toHaveCount(0);
  });

  test("no tiene desplazamiento horizontal a 360 px", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addManualGame(page, "Sea of Thieves");
    await addTag(page, "Una etiqueta bastante larga para probar");
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });

    await page.goto(gamePath);

    await expect(gameTags(page)).toBeVisible();
    await expectNoHorizontalScroll(page, "la ficha con etiquetas y reseña");
  });
});

test.describe("reseña y etiquetas en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("guarda la reseña y agrega una etiqueta en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await switchToEnglish(page);
    await page.goto(gamePath);

    await page.getByRole("textbox", { name: en("game.review.title") }).fill("A gem.");
    await page.getByRole("button", { name: en("game.review.save") }).click();
    await expect(toast(page, en("game.review.saved"))).toBeVisible();
    await page.getByRole("button", { name: en("game.tags.add"), exact: true }).click();
    const field = page.getByRole("textbox", { name: en("game.tags.input") });
    await field.fill("Metroidvania");
    await field.press("Enter");

    await expect(page.getByRole("list", { name: en("game.tags.label"), exact: true }).getByText("Metroidvania")).toBeVisible();
    await expectNoSpanish(page, "la ficha con reseña y etiquetas");
  });
});
