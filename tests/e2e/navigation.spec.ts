import { expect, test } from "@playwright/test";

import { translator } from "./support/i18n.ts";
import { addFromIgdb, seedLibrary } from "./support/library.ts";
import { signIn, signInAsNewAccount, signInButton } from "./support/session.ts";

const es = translator("es");
const MANY_GAMES = 214;
const MOUSE_WHEEL_PX = 600;
const MOBILE_FIELD_FONT_SIZE = "16px";

const WIDE_SECTIONS = [
  { label: es("nav.sections.library"), heading: es("library.title") },
  { label: es("nav.sections.check"), heading: es("nav.sections.check") },
  { label: es("nav.sections.import"), heading: es("import.title") },
  { label: es("nav.sections.subscriptions"), heading: es("subscriptions.title") },
];

test.describe("navegación", () => {
  test("Encabezado en la PC", { tag: "@desktop" }, async ({ page }) => {
    await signIn(page);
    const menu = page.getByRole("navigation", { name: es("nav.main") });

    for (const { label, heading } of WIDE_SECTIONS) {
      await menu.getByRole("link", { name: label }).click();

      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(menu.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("link", { name: es("nav.addGame") })).toBeVisible();
      await expect(page.getByRole("link", { name: es("nav.settings") })).toBeVisible();
      await expect(page.getByRole("searchbox")).toBeVisible();
    }
  });

  test("Navegación en el celu", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);
    const bar = page.getByRole("navigation", { name: es("nav.bar") });

    await bar.getByRole("link", { name: es("nav.sections.import") }).click();

    await expect(page.getByRole("heading", { level: 1, name: es("import.title") })).toBeVisible();
    await expect(bar.getByRole("link", { name: es("nav.sections.import") })).toHaveAttribute("aria-current", "page");
    await expect(bar.getByRole("link", { name: es("nav.sections.library") })).not.toHaveAttribute("aria-current");
    await expect(page.getByRole("navigation", { name: es("nav.main") })).toBeHidden();
  });

  test("Abrir Ajustes desde el celu", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);

    await page.getByRole("link", { name: "Ajustes" }).click();

    await page.waitForURL("**/settings/account");
    await expect(page.getByRole("heading", { level: 1, name: "Ajustes" })).toBeVisible();
  });

  test("Estadísticas oculta", async ({ page }) => {
    await signIn(page);

    const statistics = page.getByRole("link", { name: "Estadísticas" });

    await expect(statistics).toHaveCount(0);
  });

  test("Llamado a la acción", async ({ page }) => {
    await signIn(page);

    const invitation = page.getByRole("link", { name: /^Agregá/ });

    await expect(invitation).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/\b(Agrega|Añade)\b/);
  });

  test("el avatar muestra la inicial del usuario", async ({ page }) => {
    await signIn(page);

    const avatar = page.getByRole("link", { name: "Ajustes" });

    await expect(avatar).toHaveText("L");
  });

  test("buscar en el encabezado lleva a ¿Lo tengo? con el texto", { tag: "@desktop" }, async ({ page }) => {
    await signIn(page);

    await page.getByRole("searchbox").fill("Hades");
    await page.keyboard.press("Enter");

    await page.waitForURL("**/check?q=Hades");
    await expect(page.getByRole("heading", { level: 1, name: "¿Lo tengo?" })).toBeVisible();
  });

  test("Cierre de sesión", async ({ page }) => {
    await signIn(page);
    await page.getByRole("link", { name: "Ajustes" }).click();
    await page.waitForURL("**/settings/account");

    await page.getByRole("button", { name: "Cerrar sesión" }).click();

    await expect(signInButton(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/login");
    await page.goto("/library");
    await expect(signInButton(page)).toBeVisible();
  });
});

test.describe("marco de Tukiteca", () => {
  test("Sistema en modo claro", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await signIn(page);

    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

    expect(background).toBe("rgb(15, 21, 18)");
  });

  test("Título de una pantalla", async ({ page }) => {
    await signIn(page);
    await page.goto("/subscriptions");

    const fontFamily = await page.getByRole("heading", { level: 1, name: es("subscriptions.title") }).evaluate((title) => getComputedStyle(title).fontFamily);

    expect(fontFamily).toMatch(/^"?Bricolage Grotesque/);
  });

  test("Mis juegos con muchos juegos", { tag: "@desktop" }, async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_GAMES);
    const viewport = page.viewportSize() ?? { width: 0, height: 0 };
    await page.mouse.move(viewport.width / 2, viewport.height / 2);

    await page.mouse.wheel(0, MOUSE_WHEEL_PX);

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const scrollbar = await page.evaluate(() => ({
      scrollbarWidth: getComputedStyle(document.documentElement).scrollbarWidth,
      gutter: window.innerWidth - document.documentElement.clientWidth,
    }));
    expect(scrollbar).toEqual({ scrollbarWidth: "none", gutter: 0 });
  });

  test("Buscador del celu", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);
    await page.goto("/check");

    const fontSize = await page.getByRole("searchbox", { name: es("check.searchLabel") }).evaluate((field) => getComputedStyle(field).fontSize);

    expect(fontSize).toBe(MOBILE_FIELD_FONT_SIZE);
  });

  test("Título de la sección", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);
    await page.goto("/check");

    await page.getByRole("navigation", { name: es("nav.bar") }).getByRole("link", { name: es("nav.sections.library") }).click();

    await expect(page.getByRole("heading", { level: 1, name: es("library.title") })).toBeVisible();
  });

  test("Volver desde una ficha", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");

    await page.goto(gamePath);

    await expect(page.getByRole("link", { name: es("game.backLabel") })).toHaveAttribute("href", "/library");
  });
});
