import { expect, type Page, test } from "@playwright/test";

import { APP_NAME } from "../../src/shared/app-name.ts";
import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addFromIgdb, seedLibrary } from "./support/library.ts";
import { signIn, signInAsNewAccount, signInButton } from "./support/session.ts";

const es = translator("es");
const en = translator("en");
const MANY_GAMES = 214;
const MOUSE_WHEEL_PX = 600;
const MOBILE_FIELD_FONT_SIZE = "16px";
// 72 px de barra más su borde de abajo.
const WIDE_BAR_MAX_HEIGHT_PX = 73;
const MIN_PC_SECTION_HEIGHT_PX = 36;
const MEDIUM_WINDOW = { width: 1100, height: 800 };
const TABLET_WINDOW = { width: 900, height: 1200 };
// Lo que queda de la pantalla para la página, con las barras del navegador y del sistema.
const FULL_HD_WINDOW = { width: 1920, height: 912 };
const ULTRAWIDE_WINDOW = { width: 3440, height: 1300 };
const GAMES_ON_SCREEN = 14;

const WIDE_SECTIONS = [
  { label: es("nav.sections.library"), heading: es("library.title") },
  { label: es("nav.sections.check"), heading: es("nav.sections.check") },
  { label: es("nav.sections.import"), heading: es("import.title") },
  { label: es("nav.sections.subscriptions"), heading: es("subscriptions.title") },
];

/** El botón de un filtro de Mis juegos, que en el diseño mide 36 px. */
async function filterButtonHeight(page: Page): Promise<number> {
  const box = await page.getByRole("button", { name: es("filters.names.store"), exact: true }).boundingBox();
  return box?.height ?? 0;
}

/** Cuántas tarjetas de Mis juegos entran en la primera fila. */
async function gridColumns(page: Page): Promise<number> {
  const tops = await page.getByRole("article").evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top));
  return tops.filter((top) => top === tops[0]).length;
}

/** Qué parte del alto de la ventana ocupan el título y los filtros, arriba de los juegos. */
async function shareAboveGames(page: Page): Promise<number> {
  const firstCard = await page.getByRole("article").first().boundingBox();
  return (firstCard?.y ?? 0) / (page.viewportSize()?.height ?? 1);
}

test.describe("el tamaño según la pantalla", { tag: "@desktop" }, () => {
  test.beforeEach(async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, GAMES_ON_SCREEN);
  });

  test("Notebook de 1440 px", async ({ page }) => {
    const height = await filterButtonHeight(page);

    expect(height).toBe(36);
  });

  test("Monitor de 1920 px", async ({ page }) => {
    const columns = await gridColumns(page);

    await page.setViewportSize(FULL_HD_WINDOW);

    await expect.poll(() => filterButtonHeight(page)).toBeCloseTo(45, 1);
    expect(columns).toBe(6);
    expect(await gridColumns(page)).toBe(columns);
  });

  test("Monitor ultraancho", async ({ page }) => {
    await page.setViewportSize(FULL_HD_WINDOW);
    await expect.poll(() => filterButtonHeight(page)).toBeCloseTo(45, 1);
    const fullHdShare = await shareAboveGames(page);

    await page.setViewportSize(ULTRAWIDE_WINDOW);

    // 2,2 % del alto, y no 1,0417 % del ancho: 28,6 px de letra en vez de 35,8.
    await expect.poll(() => filterButtonHeight(page)).toBeCloseTo((36 * 28.6) / 16, 0);
    expect(await shareAboveGames(page)).toBeLessThanOrEqual(fullHdShare + 0.01);
    await expectNoHorizontalScroll(page, "Mis juegos en un monitor ultraancho");
  });

  // Con zoom, el navegador le da a la página una ventana más chica y agranda cada píxel.
  [1.5, 2].forEach((zoom) => {
    test(`Zoom del navegador: ${zoom * 100} %`, async ({ page }) => {
      await page.setViewportSize({
        width: Math.round(FULL_HD_WINDOW.width / zoom),
        height: Math.round(FULL_HD_WINDOW.height / zoom),
      });

      const title = await page.getByRole("heading", { level: 1 }).evaluate((h1) => Number.parseFloat(getComputedStyle(h1).fontSize));
      expect(title * zoom).toBeGreaterThan(55);

      for (const path of ["/library", "/add", "/check", "/import", "/subscriptions", "/stores", "/settings/statuses"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoHorizontalScroll(page, `${path} con zoom de ${zoom * 100} %`);
      }
    });
  });
});

test.describe("navegación", () => {
  test("Encabezado en la PC", { tag: "@desktop" }, async ({ page }) => {
    await signIn(page);
    const menu = page.getByRole("navigation", { name: es("nav.main") });

    for (const { label, heading } of WIDE_SECTIONS) {
      await menu.getByRole("link", { name: label }).click();

      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(menu.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
      // En la biblioteca sin juegos, «Agregar juego» está también debajo del cofre.
      await expect(page.getByRole("banner").getByRole("link", { name: es("nav.addGame") })).toBeVisible();
      await expect(page.getByRole("link", { name: es("nav.settings") })).toBeVisible();
      await expect(page.getByRole("searchbox")).toBeVisible();
    }
    // Todo en un renglón: la barra no crece más que su alto mínimo.
    const header = await page.getByRole("banner").boundingBox();
    expect(header?.height ?? 0).toBeLessThanOrEqual(WIDE_BAR_MAX_HEIGHT_PX);
    await expect(page.getByRole("link", { name: es("nav.logo") })).toBeVisible();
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

    const invitation = page.getByRole("main").getByRole("link", { name: es("library.emptyAction") });

    await expect(page.getByText("Agregá tu primer juego, o traé los que ya tenés en otra tienda.")).toBeVisible();
    await expect(invitation).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/\b(Agrega|Añade)\b/);
  });

  test("Sin Tiendas ni círculo con la inicial", { tag: "@desktop" }, async ({ page }) => {
    await signIn(page);

    const header = page.getByRole("banner");

    await expect(header.getByRole("link", { name: es("settings.stores") })).toHaveCount(0);
    await expect(header.getByRole("link", { name: es("nav.settings") })).toHaveText("");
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

    expect(background).toBe("rgb(15, 18, 19)");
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

  test("Sin lupa en ¿Lo tengo?", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);

    await page.goto("/check");

    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: es("nav.logo") })).toBeVisible();
    await expect(header.getByRole("link", { name: es("nav.addGame") })).toBeVisible();
    await expect(header.getByRole("link", { name: es("nav.settings") })).toBeVisible();
    await expect(header.getByRole("link", { name: es("nav.search") })).toHaveCount(0);
  });

  test("En Tiendas", async ({ page }) => {
    await signIn(page);

    await page.goto("/stores");

    await expect(page.getByRole("link", { name: es("nav.settings") })).toHaveAttribute("aria-current", "page");
    await expect(page.locator('nav a[aria-current="page"]')).toHaveCount(0);
  });

  test("Logo", async ({ page }) => {
    await signIn(page);

    const logo = page.getByRole("link", { name: es("nav.logo") });

    await expect(logo).toBeVisible();
    await expect(logo).toHaveText(APP_NAME);
    await expect(logo.locator("svg")).toBeVisible();
  });

  test("Secciones de la PC", { tag: "@desktop" }, async ({ page }) => {
    await signIn(page);

    const heights = await page
      .getByRole("navigation", { name: es("nav.main") })
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));

    expect(heights).toHaveLength(4);
    heights.forEach((height) => expect(height).toBeGreaterThanOrEqual(MIN_PC_SECTION_HEIGHT_PX));
  });

  test("Buscar desde el celu", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);
    await page.goto("/subscriptions");

    await page.getByRole("banner").getByRole("link", { name: es("nav.search") }).click();

    await page.waitForURL("**/check?focus=search");
    await expect(page.getByRole("searchbox", { name: es("check.searchLabel") })).toBeFocused();
  });

  test("Ventana de 1100 px", { tag: "@desktop" }, async ({ page }) => {
    await page.setViewportSize(MEDIUM_WINDOW);
    await signIn(page);

    const header = page.getByRole("banner");

    const box = await header.boundingBox();
    expect(box?.height ?? 0).toBeLessThanOrEqual(WIDE_BAR_MAX_HEIGHT_PX);
    await expect(header.getByRole("link", { name: es("nav.search") })).toBeVisible();
    await expect(header.getByRole("searchbox")).toBeHidden();
    await expect(header.getByRole("link", { name: es("nav.addGame") })).toBeVisible();
    await expect(header.getByText(es("nav.addGame"), { exact: true })).not.toBeInViewport();
  });

  test("La lupa en una ventana mediana", { tag: "@desktop" }, async ({ page }) => {
    await page.setViewportSize(MEDIUM_WINDOW);
    await signIn(page);

    await page.getByRole("banner").getByRole("link", { name: es("nav.search") }).click();

    await page.waitForURL("**/check?focus=search");
    await expect(page.getByRole("searchbox", { name: es("check.searchLabel") })).toBeFocused();
  });

  test("Buscar desde la barra", { tag: "@desktop" }, async ({ page }) => {
    await signIn(page);

    await page.getByRole("banner").getByRole("searchbox", { name: es("nav.search") }).fill("hollow");
    await page.keyboard.press("Enter");

    await page.waitForURL("**/check?q=hollow");
    await expect(page.getByRole("heading", { level: 1, name: es("nav.sections.check") })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: es("check.searchLabel") })).toHaveValue("hollow");
  });

  test("Tablet", { tag: "@desktop" }, async ({ page }) => {
    await page.setViewportSize(TABLET_WINDOW);

    await signIn(page);

    await expect(page.getByRole("navigation", { name: es("nav.bar") })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: es("nav.search") })).toBeVisible();
    await expect(page.getByRole("navigation", { name: es("nav.main") })).toBeHidden();
  });

  test("Al bajar en la PC", { tag: "@desktop" }, async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_GAMES);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.getByRole("banner")).toBeInViewport();
    expect((await page.getByRole("banner").boundingBox())?.y).toBe(0);
    await expect(page.getByRole("heading", { level: 1, name: es("library.title") })).not.toBeInViewport();
  });

  test("Al bajar en el celu", { tag: "@mobile" }, async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_GAMES);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect((await page.getByRole("banner").boundingBox())?.y).toBe(0);
    await expect(page.getByRole("navigation", { name: es("nav.bar") })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { level: 1, name: es("library.title") })).not.toBeInViewport();
  });
});

test.describe("pantalla que no existe", () => {
  test("Dirección que no existe", async ({ page }) => {
    await signIn(page);

    await page.goto("/no-existe");

    await expect(page.getByRole("heading", { level: 1, name: es("nav.notFound.title") })).toBeVisible();
    await expect(page.getByText(es("nav.notFound.text"))).toBeVisible();
    await expect(page.getByRole("link", { name: es("nav.notFound.back") })).toBeVisible();
    await expect(page.locator("main svg")).toHaveCount(2);
    await expect(page.getByRole("navigation")).toHaveCount(0);
  });

  test("Volver a Mis juegos", async ({ page }) => {
    await signIn(page);
    await page.goto("/no-existe");

    await page.getByRole("link", { name: es("nav.notFound.back") }).click();

    await page.waitForURL("**/library");
    await expect(page.getByRole("heading", { level: 1, name: es("library.title") })).toBeVisible();
  });

  test("Título en dos renglones", { tag: "@mobile" }, async ({ page }) => {
    await signIn(page);

    await page.goto("/no-existe");

    // Cada palabra del título con el renglón en el que cae.
    const lines = await page.getByRole("heading", { level: 1 }).evaluate((title) => {
      const text = title.firstChild as Text;
      const words = (text.textContent ?? "").split(" ");
      let start = 0;
      return words.map((word) => {
        const range = document.createRange();
        range.setStart(text, start);
        range.setEnd(text, start + word.length);
        start += word.length + 1;
        return { word, top: Math.round(range.getBoundingClientRect().top) };
      });
    });
    const tops = [...new Set(lines.map(({ top }) => top))];
    expect(tops).toHaveLength(2);
    expect(lines.filter(({ top }) => top === tops[1]).map(({ word }) => word).join(" ")).toBe("esa pantalla");
  });
});

test.describe("pantalla que no existe en inglés", { tag: "@i18n" }, () => {
  test.use({ locale: "es-AR" });

  test("la pantalla que no existe en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);

    await page.goto("/no-existe");

    await expect(page.getByRole("heading", { level: 1, name: en("nav.notFound.title") })).toBeVisible();
    await expect(page.getByRole("link", { name: en("nav.notFound.back") })).toBeVisible();
    await expectNoSpanish(page, "la pantalla que no existe");
  });
});

test.describe("el marco en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("las barras en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);

    await page.goto("/library");

    const sections = page.getByRole("navigation", { name: new RegExp(`^(${en("nav.main")}|${en("nav.bar")})$`) }).filter({ visible: true });
    for (const name of [en("nav.sections.library"), en("nav.sections.check"), en("nav.sections.import"), en("nav.sections.subscriptions")]) {
      await expect(sections.getByRole("link", { name })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: en("nav.logo") })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: en("library.title") })).toBeVisible();
    await expectNoSpanish(page, "las barras");
    await expectNoHorizontalScroll(page, "las barras");
  });
});
