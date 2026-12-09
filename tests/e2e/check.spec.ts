import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb, openIgdbForm, saveIgdbForm } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const en = translator("en");

function checkBox(page: Page, name = "Nombre del juego"): Locator {
  return page.getByRole("searchbox", { name });
}

function result(page: Page, title: string): Locator {
  return page.getByRole("article").filter({ has: page.getByRole("heading", { name: title }) });
}

async function search(page: Page, text: string): Promise<void> {
  await page.goto("/check");
  await checkBox(page).fill(text);
}

test.describe("¿Lo tengo?", () => {
  test("Búsqueda corta", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "sid", "Sid Meier's Civilization VI");

    await search(page, "civ");

    await expect(result(page, "Sid Meier's Civilization VI")).toBeVisible();
    await expect(page.getByText("1 resultado en tu biblioteca")).toBeVisible();
  });

  test("Nombre alternativo", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "grand theft", "Grand Theft Auto V");

    await search(page, "GTA V");

    await expect(result(page, "Grand Theft Auto V")).toBeVisible();
  });

  test("Una sola letra", async ({ page }) => {
    await signInAsNewAccount(page);

    await search(page, "c");

    await expect(page.getByText("Escribí al menos 2 letras del nombre.")).toBeVisible();
  });

  test("Propio", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, hades, "Steam", "Comprado");

    await search(page, "hades");

    await expect(result(page, "Hades").getByText("Ya lo tenés")).toBeVisible();
  });

  test("Prestado por la familia", async ({ page }) => {
    await signInAsNewAccount(page);
    const portal = await addFromIgdb(page, "portal", "Portal 2");
    await addCopy(page, portal, "Steam", "Familia");

    await search(page, "portal");

    const card = result(page, "Portal 2");
    await expect(card.getByText("Prestado por tu familia")).toBeVisible();
    await expect(card.getByText("Es de alguien de tu familia de Steam. Si salís de la familia, lo perdés.")).toBeVisible();
  });

  test("Por suscripción", async ({ page }) => {
    await signInAsNewAccount(page);
    const outerWilds = await addFromIgdb(page, "outer", "Outer Wilds");
    await addCopy(page, outerWilds, "Game Pass", "Suscripción");

    await search(page, "outer");

    const card = result(page, "Outer Wilds");
    await expect(card.getByText("Por suscripción")).toBeVisible();
    await expect(
      card.getByText("Lo jugás con Game Pass, pero no es tuyo: si cancelás la suscripción, lo perdés."),
    ).toBeVisible();
  });

  test("Ya no lo tiene", async ({ page }) => {
    await signInAsNewAccount(page);
    const outerWilds = await addFromIgdb(page, "outer", "Outer Wilds");
    await addCopy(page, outerWilds, "Game Pass", "Suscripción");
    await page.getByRole("button", { name: "Ya no lo tengo", exact: true }).click();
    await page.getByRole("dialog", { name: "Ya no lo tengo" }).getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("button", { name: "Recuperar" })).toBeVisible();

    await search(page, "outer");

    const card = result(page, "Outer Wilds");
    await expect(card.getByText("Ya no lo tenés").first()).toBeVisible();
    await expect(card.getByText("Lo jugaste con Game Pass. Tu puntaje y tus horas siguen guardados.")).toBeVisible();
  });

  test("En la biblioteca sin copias", async ({ page }) => {
    await signInAsNewAccount(page);
    const dialog = await openIgdbForm(page, "frost", "Frostpunk");
    await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: "Quiero jugarlo" });
    await saveIgdbForm(page, dialog, "Frostpunk");

    await search(page, "frost");

    const card = result(page, "Frostpunk");
    await expect(card.getByText("No lo tenés")).toBeVisible();
    await expect(card.getByText("Está en tu biblioteca, en «Quiero jugarlo».")).toBeVisible();
  });

  test("Juego oculto", async ({ page }) => {
    await signInAsNewAccount(page);
    const eightBit = await addFromIgdb(page, "8bi", "8BitMMO");
    await addCopy(page, eightBit, "Steam", "Comprado");
    await page.getByRole("button", { name: "Ocultar" }).click();
    await expect(page.getByRole("button", { name: "Volver a mostrar" })).toBeVisible();

    await search(page, "8bit");

    const card = result(page, "8BitMMO");
    await expect(card.getByText("Ya lo tenés")).toBeVisible();
    await expect(card.getByText("Lo ocultaste")).toBeVisible();
  });

  test("Copias de Civilization VI", async ({ page }) => {
    await signInAsNewAccount(page);
    const civilization = await addFromIgdb(page, "sid", "Sid Meier's Civilization VI");
    await addCopy(page, civilization, "Epic Games", "Gratis", "2020-05-14");
    await addCopy(page, civilization, "Steam", "Comprado", "2023-08-10");

    await search(page, "civ");

    await expect(page.getByRole("list", { name: "Copias de Sid Meier's Civilization VI" }).getByRole("listitem")).toHaveText([
      "Epic Games · Gratis · may 2020",
      "Steam · Comprado · ago 2023",
    ]);
  });

  test("Sin resultados", async ({ page }) => {
    await signInAsNewAccount(page);

    await search(page, "Hades II");

    await expect(page.getByRole("heading", { name: "“Hades II” no está en tu biblioteca" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Agregar a tu biblioteca" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ya lo tengo en otro lado" })).toBeVisible();
  });

  test("Ya lo tiene en otro lado", async ({ page }) => {
    await signInAsNewAccount(page);
    await search(page, "Celeste");

    await page.getByRole("link", { name: "Ya lo tengo en otro lado" }).click();
    await expect(page.getByRole("searchbox", { name: "Buscar juego" })).toHaveValue("Celeste");
    await page.getByRole("listitem").filter({ has: page.getByText("Celeste", { exact: true }) }).getByRole("button", { name: "Agregar" }).click();

    const dialog = page.getByRole("dialog", { name: "Agregar «Celeste»" });
    await expect(dialog.getByRole("combobox", { name: "Tienda" })).toBeVisible();
  });

  test("Repetir una búsqueda", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "frost", "Frostpunk");
    await search(page, "Frostpunk");
    await checkBox(page).press("Enter");
    await page.getByRole("button", { name: "Borrar búsqueda" }).click();
    await page.reload();

    await page.getByRole("button", { name: "Frostpunk" }).click();

    await expect(result(page, "Frostpunk")).toBeVisible();
    await page.reload();
    await expect(checkBox(page)).toHaveValue("Frostpunk");
    await expect(result(page, "Frostpunk")).toBeVisible();
  });

  test("no tiene desplazamiento horizontal a 360 px", async ({ page }) => {
    await signInAsNewAccount(page);
    const civilization = await addFromIgdb(page, "sid", "Sid Meier's Civilization VI");
    await addCopy(page, civilization, "Epic Games", "Gratis", "2020-05-14");
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });

    await search(page, "civ");

    await expect(result(page, "Sid Meier's Civilization VI")).toBeVisible();
    await expectNoHorizontalScroll(page, "¿Lo tengo?");
  });

});

test.describe("¿Lo tengo? en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("recorre «¿Lo tengo?» en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, hades, "Steam", "Comprado");
    await switchToEnglish(page);

    await page.goto("/check");
    await checkBox(page, en("check.searchLabel")).fill("hades");

    await expect(result(page, "Hades").getByText(en("check.verdicts.owned"))).toBeVisible();
    await expect(page.getByText(en("check.results", { count: 1 }))).toBeVisible();
    await expectNoSpanish(page, "¿Lo tengo?");
    await checkBox(page, en("check.searchLabel")).fill("Hades II");
    await expect(page.getByRole("heading", { name: en("check.noMatch.title", { query: "Hades II" }) })).toBeVisible();
    await expectNoSpanish(page, "¿Lo tengo? sin resultados");
  });
});
