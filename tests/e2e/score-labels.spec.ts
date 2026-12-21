import { expect, type Page, test } from "@playwright/test";

import { switchToEnglish, translator } from "./support/i18n.ts";
import { gameCard, openIgdbForm, saveIgdbForm } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

const es = translator("es");
const en = translator("en");
const EXCELLENT = es("score.labels.excellent");
const SWITCH = "Mostrar etiqueta del puntaje";

/** Hollow Knight con 9.8 desde el formulario de alta; devuelve la ruta de su ficha. */
async function addHollowKnight(page: Page): Promise<string> {
  const dialog = await openIgdbForm(page, "hollow", "Hollow Knight");
  await dialog.getByRole("textbox", { name: "Puntaje" }).fill("9.8");
  return saveIgdbForm(page, dialog, "Hollow Knight");
}

async function turnLabelsOn(page: Page, name = SWITCH): Promise<void> {
  await page.goto("/settings/account");
  const toggle = page.getByRole("switch", { name });
  await toggle.click();
  await expect(toggle).toBeChecked();
}

test.describe("etiquetas del puntaje", () => {
  test("Usuario nuevo", async ({ page }) => {
    await signInAsNewAccount(page);

    await page.goto("/settings/account");

    await expect(page.getByRole("switch", { name: SWITCH })).not.toBeChecked();
  });

  test("Puntaje alto", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addHollowKnight(page);

    await page.goto("/library");
    await expect(gameCard(page, "Hollow Knight")).toContainText("9.8");
    await expect(gameCard(page, "Hollow Knight")).not.toContainText("Excelente");
    await page.goto(gamePath);

    await expect(page.getByRole("textbox", { name: "Puntaje" })).toHaveValue("9.8");
    await expect(page.getByText("Excelente")).toHaveCount(0);
  });

  test("Prender las etiquetas y Puntaje con etiqueta", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addHollowKnight(page);

    await turnLabelsOn(page);

    // Se llega navegando, sin recargar: el refresco del ajuste ya alcanza a la biblioteca y a la ficha.
    await page.getByRole("link", { name: es("nav.sections.library") }).first().click();
    await page.waitForURL("**/library");
    await expect(gameCard(page, "Hollow Knight")).toContainText(`· ${EXCELLENT}`);
    await page.getByRole("link", { name: es("library.card.open", { title: "Hollow Knight" }) }).click();
    await page.waitForURL(`**${gamePath}`);
    await expect(page.getByRole("textbox", { name: es("game.score.input") })).toHaveValue("9.8");
    await expect(page.getByText(`· ${EXCELLENT}`).filter({ visible: true }).first()).toBeVisible();
  });
});

test.describe("etiquetas del puntaje en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("muestra «Excellent» con las etiquetas prendidas", async ({ page }) => {
    await signInAsNewAccount(page);
    await addHollowKnight(page);
    await switchToEnglish(page);

    await turnLabelsOn(page, en("settings.scoreLabel"));

    await page.goto("/library");
    await expect(gameCard(page, "Hollow Knight")).toContainText(`· ${en("score.labels.excellent")}`);
  });
});
