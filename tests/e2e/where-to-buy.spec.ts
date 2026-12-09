import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addFromIgdb, gameCard } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const MONTHS_AGO = 2;
const LAST_SAFE_DAY = 28;
const STORE_LINK = "https://store.steampowered.com/app/323190";
const en = translator("en");

type Note = Readonly<{ store: string; url?: string; price?: string; currency?: string; seenOn?: string }>;

/** El mismo día de hace dos meses, en el formato del campo de fecha. */
function twoMonthsAgo(): string {
  const today = new Date();
  const date = new Date(today.getFullYear(), today.getMonth() - MONTHS_AGO, Math.min(today.getDate(), LAST_SAFE_DAY));
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function buySection(page: Page): Locator {
  return page.locator("#buy");
}

async function chooseCurrency(dialog: Locator, query: string, option: string): Promise<void> {
  await dialog.getByRole("button", { name: "Elegí la moneda" }).click();
  await dialog.getByRole("searchbox", { name: "Buscar moneda" }).fill(query);
  await dialog.getByRole("button", { name: option }).click();
}

/** Anota dónde comprarlo desde la ficha; deja el diálogo abierto si no se pudo guardar. */
async function note(page: Page, gamePath: string, { store, url, price, currency, seenOn }: Note): Promise<Locator> {
  await page.goto(gamePath);
  await page.getByRole("button", { name: "Anotar dónde comprarlo" }).click();
  const dialog = page.getByRole("dialog", { name: "Anotar dónde comprarlo" });
  await dialog.getByRole("combobox", { name: "Tienda" }).selectOption({ label: store });

  if (url) {
    await dialog.getByLabel("Link (opcional)").fill(url);
  }

  if (price) {
    await dialog.getByLabel("Precio (opcional)").fill(price);
  }

  if (currency) {
    await chooseCurrency(dialog, currency, `${currency} · Peso argentino`);
  }

  if (seenOn) {
    await dialog.getByLabel("Visto el (opcional)").fill(seenOn);
  }

  await dialog.getByRole("button", { name: "Guardar" }).click();
  return dialog;
}

test.describe("Dónde comprarlo", () => {
  test("Con precio", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");

    const dialog = await note(page, frostpunk, { store: "Steam", url: STORE_LINK, price: "1000", currency: "ARS" });

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: "Guardado" })).toBeVisible();
    await expect(buySection(page)).toContainText(/Steam · ARS 1000 · Visto el \d+ \S+/);
    await expect(buySection(page).getByRole("link", { name: "Ir a la tienda: Steam" })).toHaveAttribute("href", STORE_LINK);
  });

  test("Solo la tienda", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");

    await note(page, frostpunk, { store: "Microsoft Store" });

    await expect(buySection(page).getByText("Microsoft Store", { exact: true })).toBeVisible();
    await expect(buySection(page)).not.toContainText("Visto el");
  });

  test("Precio sin moneda", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");

    const dialog = await note(page, frostpunk, { store: "Steam", price: "1000" });

    await expect(dialog.getByText("Elegí la moneda del precio")).toBeVisible();
    await page.goto(frostpunk);
    await expect(buySection(page)).not.toContainText("Steam");
  });

  test("Buscar una moneda", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");
    await page.goto(frostpunk);
    await page.getByRole("button", { name: "Anotar dónde comprarlo" }).click();
    const dialog = page.getByRole("dialog", { name: "Anotar dónde comprarlo" });

    await chooseCurrency(dialog, "euro", "EUR · Euro");

    await expect(dialog.getByRole("button", { name: "EUR · Euro" })).toBeVisible();
  });

  test("Tarjeta de la biblioteca", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");
    await note(page, frostpunk, { store: "Steam", price: "1000", currency: "ARS" });
    await expect(buySection(page)).toContainText("ARS 1000");

    await page.goto("/library");

    await expect(gameCard(page, "Frostpunk")).toContainText("Dónde comprarlo: Steam · ARS 1000");
  });

  test("Precio de hace dos meses", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");

    await note(page, frostpunk, { store: "Steam", price: "1000", currency: "ARS", seenOn: twoMonthsAgo() });

    await expect(buySection(page).getByText("Precio de hace 2 meses, puede haber cambiado")).toBeVisible();
  });

  test("Actualizar el precio", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");
    await note(page, frostpunk, { store: "Steam", price: "1000", currency: "ARS", seenOn: twoMonthsAgo() });
    await expect(buySection(page).getByText("Precio de hace 2 meses, puede haber cambiado")).toBeVisible();

    await buySection(page).getByRole("button", { name: "Editar lo anotado en Steam" }).click();
    const dialog = page.getByRole("dialog", { name: "Editar dónde comprarlo" });
    await dialog.getByLabel("Precio (opcional)").fill("900");
    await dialog.getByRole("button", { name: "Guardar" }).click();

    await expect(buySection(page)).toContainText("Steam · ARS 900");
    await expect(buySection(page).getByText(/Precio de hace/)).toHaveCount(0);
  });

  test("lo anotado se ve en «¿Lo tengo?»", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");
    await note(page, frostpunk, { store: "Steam", url: STORE_LINK, price: "1000", currency: "ARS" });
    await expect(buySection(page)).toContainText("ARS 1000");

    await page.goto("/check?q=frost");

    const result = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Frostpunk" }) });
    await expect(result.getByText("Dónde comprarlo")).toBeVisible();
    await expect(result.getByText("ARS 1000")).toBeVisible();
    await expect(result.getByRole("link", { name: "Ir a la tienda" })).toHaveAttribute("href", STORE_LINK);
    await result.getByRole("link", { name: "Editar" }).click();
    await page.waitForURL("**/games/**#buy");
  });

  test("no tiene desplazamiento horizontal a 360 px", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");
    await note(page, frostpunk, { store: "Steam", url: STORE_LINK, price: "1000", currency: "ARS" });
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });

    await page.goto(frostpunk);

    await expect(buySection(page)).toContainText("ARS 1000");
    await expectNoHorizontalScroll(page, "la ficha con dónde comprarlo");
    await page.getByRole("button", { name: "Anotar dónde comprarlo" }).click();
    await page.getByRole("button", { name: "Elegí la moneda" }).click();
    await expectNoHorizontalScroll(page, "el diálogo de dónde comprarlo");
  });
});

test.describe("Dónde comprarlo en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("anota y muestra dónde comprarlo en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    const frostpunk = await addFromIgdb(page, "frost", "Frostpunk");
    await switchToEnglish(page);
    await page.goto(frostpunk);

    await page.getByRole("button", { name: en("game.buy.add") }).click();
    const dialog = page.getByRole("dialog", { name: en("game.buy.dialog.title") });
    await dialog.getByRole("combobox", { name: en("copy.fields.store") }).selectOption({ label: "Steam" });
    await dialog.getByLabel(en("game.buy.dialog.price")).fill("19.99");
    await dialog.getByRole("button", { name: en("currency.choose") }).click();
    await dialog.getByRole("searchbox", { name: en("currency.search") }).fill("usd");
    await dialog.getByRole("button", { name: "USD · US Dollar" }).click();
    await expectNoSpanish(page, "el diálogo de dónde comprarlo");
    await dialog.getByRole("button", { name: en("common.save") }).click();

    await expect(buySection(page)).toContainText("Steam · USD 19.99");
    await expectNoSpanish(page, "la ficha con dónde comprarlo");
  });
});
