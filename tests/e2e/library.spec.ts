import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectTabOrderAndVisibleFocus, measureInteractive } from "./support/accessibility.ts";
import {
  addCopy,
  addFromIgdb,
  gameCard,
  openIgdbForm,
  openManualForm,
  resultRow,
  saveIgdbForm,
  searchBox,
} from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

const MIN_TOUCH_TARGET_PX = 44;
const NARROW_VIEWPORT = { width: 360, height: 740 };
const SLIDER = ['[role="slider"]'];

test.describe("agregar juegos", () => {
  test("Sugerencias desde tres letras", async ({ page }) => {
    await signInAsNewAccount(page);
    await page.goto("/add");

    await searchBox(page).fill("hol");

    await expect(resultRow(page, "Hollow Knight")).toContainText("2017");
    await expect(resultRow(page, "Hollow Knight: Silksong")).toContainText("2025");
  });

  test("Agregar un juego nuevo", async ({ page }) => {
    await signInAsNewAccount(page);

    const gamePath = await addFromIgdb(page, "outer", "Outer Wilds");

    await page.goto(gamePath);
    await expect(page.getByRole("heading", { level: 1, name: "Outer Wilds" })).toBeVisible();
    await expect(page.getByText("2019 · Mobius Digital")).toBeVisible();
    await expect(page.getByText(/unas 17 h · IGDB/).filter({ visible: true })).toBeVisible();
    await page.goto("/library");
    await expect(gameCard(page, "Outer Wilds")).toBeVisible();
  });

  test("Carga mínima", async ({ page }) => {
    await signInAsNewAccount(page);
    await openManualForm(page);

    await page.getByRole("textbox", { name: "Título" }).fill("Cartas del Faro");
    await page.getByRole("button", { name: "Guardar juego" }).click();

    await page.waitForURL("**/library");
    await expect(gameCard(page, "Cartas del Faro").getByText("A MANO")).toBeVisible();
  });
});

test.describe("vista de la biblioteca", () => {
  async function libraryWithScoredGame(page: Parameters<typeof signInAsNewAccount>[0]): Promise<void> {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, gamePath, "Steam", "Comprado");
    await page.goto(gamePath);

    const saved = page.waitForResponse((response) => response.request().method() === "POST");
    await page.getByRole("button", { name: "Subir 0.1" }).click();
    await saved;

    await page.goto("/library");
  }

  test("Grilla en la PC", { tag: "@desktop" }, async ({ page }) => {
    await libraryWithScoredGame(page);

    const card = gameCard(page, "Hades");
    const display = await page
      .locator("article")
      .first()
      .evaluate((element) => getComputedStyle(element.parentElement as HTMLElement).display);

    expect(display).toBe("grid");
    await expect(card.getByText("0.1")).toBeVisible();
    await expect(card.getByText("Backlog")).toBeVisible();
    await expect(card.getByText("Steam")).toBeVisible();
  });

  test("Lista en el celu", { tag: "@mobile" }, async ({ page }) => {
    await libraryWithScoredGame(page);

    const card = gameCard(page, "Hades");
    const display = await page
      .locator("article")
      .first()
      .evaluate((element) => getComputedStyle(element.parentElement as HTMLElement).display);

    expect(display).toBe("flex");
    await expect(card.getByText("Backlog")).toBeVisible();
    await expect(card.getByText("Sin empezar")).toBeVisible();
    await expect(card.getByText("Steam")).toBeVisible();
  });
});

test.describe("ficha", () => {
  test("Juego de otro usuario", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");

    await signInAsNewAccount(page);
    await page.goto(gamePath);

    await expect(page.getByRole("heading", { name: "No encontramos este juego" })).toBeVisible();
  });

  test("un id mal formado muestra lo mismo que un juego que no existe", async ({ page }) => {
    await signInAsNewAccount(page);

    await page.goto("/games/no-es-un-uuid");

    await expect(page.getByRole("heading", { name: "No encontramos este juego" })).toBeVisible();
  });

  test("Cambio de estado", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "disco", "Disco Elysium");
    await page.goto(gamePath);

    await page.getByRole("button", { name: "Cambiar estado" }).click();
    const dialog = page.getByRole("dialog", { name: "Cambiar estado" });
    await dialog.getByRole("button", { name: "Completado" }).click();
    await dialog.getByRole("button", { name: "Guardar como «Completado»" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Completado", { exact: true })).toBeVisible();
    await expect(page.getByText(/Terminado · lo terminaste el/)).toBeVisible();
  });

  test("Líneas de cada estado", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "disco", "Disco Elysium");
    await page.goto(gamePath);

    await page.getByRole("button", { name: "Cambiar estado" }).click();

    const dialog = page.getByRole("dialog", { name: "Cambiar estado" });
    await expect(dialog.getByRole("button", { name: "Completado", exact: true })).toHaveAccessibleDescription("Terminaste la historia principal");
    await expect(dialog.getByRole("button", { name: "Backlog", exact: true })).toHaveAccessibleDescription("Lo vas a jugar en algún momento, sin apuro");
    await expect(dialog.getByRole("button", { name: "Jugado", exact: true })).toHaveAccessibleDescription("Un juego sin fin que jugaste y ya no");
    await expect(dialog.getByRole("button", { name: "100%" })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Sin fin" })).toHaveCount(0);
  });

  test("Segunda copia", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "disco", "Disco Elysium");
    await addCopy(page, gamePath, "Steam", "Comprado");

    await addCopy(page, gamePath, "Nintendo Switch", "Físico");

    await expect(page.getByText("Comprado", { exact: true })).toBeVisible();
    await expect(page.getByText("Físico", { exact: true })).toBeVisible();
    await page.goto("/library");
    await expect(gameCard(page, "Disco Elysium").getByText("Steam")).toBeVisible();
    await expect(gameCard(page, "Disco Elysium").getByText("Nintendo Switch · Físico")).toBeVisible();
  });

  test("agregar una copia a un juego de «Quiero jugarlo» no le cambia el estado", async ({ page }) => {
    await signInAsNewAccount(page);
    const dialog = await openIgdbForm(page, "frost", "Frostpunk");
    await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: "Quiero jugarlo" });
    const gamePath = await saveIgdbForm(page, dialog, "Frostpunk");

    await addCopy(page, gamePath, "Microsoft Store", "Comprado");

    await expect(page.getByText(/pasó a/)).toHaveCount(0);
    await expect(page.getByText("Sin empezar · desde el", { exact: false })).toBeVisible();
    await expect(page.getByText("Quiero jugarlo", { exact: true })).toBeVisible();
  });

  test("Eliminar con confirmación", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "disco", "Disco Elysium");
    await addCopy(page, gamePath, "Steam", "Comprado");

    await page.getByRole("button", { name: "Eliminar copia de Steam" }).click();
    const dialog = page.getByRole("dialog", { name: "Eliminar copia" });
    await dialog.getByRole("button", { name: "Eliminar copia" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Eliminar copia de Steam" })).toHaveCount(0);
  });

  test("Quitar un juego agregado por error", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "outer", "Outer Wilds");
    await addFromIgdb(page, "hades", "Hades");
    await page.goto(gamePath);

    await page.getByRole("button", { name: "Quitar de la biblioteca" }).click();
    await page.getByRole("dialog", { name: "Quitar de la biblioteca" }).getByRole("button", { name: "Quitar" }).click();

    await page.waitForURL("**/library");
    await expect(gameCard(page, "Hades")).toBeVisible();
    await expect(gameCard(page, "Outer Wilds")).toHaveCount(0);
  });
});

/** En el celu los filtros están en su propia pantalla; desde 1024 px, al costado. */
async function openFilters(page: Page): Promise<Page | Locator> {
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    return page;
  }

  await page.getByRole("button", { name: "Filtros" }).click();
  return page.getByRole("dialog", { name: "Filtros" });
}

async function changeStatus(page: Page, status: string): Promise<Locator> {
  await page.getByRole("button", { name: "Cambiar estado" }).click();
  const dialog = page.getByRole("dialog", { name: "Cambiar estado" });
  await dialog.getByRole("button", { name: status, exact: true }).click();
  return dialog;
}

test.describe("«Jugado», «Sin fin» y «100%»", () => {
  test("Jugado en un juego con final", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto(gamePath);

    const dialog = await changeStatus(page, "Jugado");
    await dialog.getByRole("button", { name: "Guardar como «Jugado»" }).click();
    const confirm = page.getByRole("dialog", { name: "Marca «Sin fin»" });
    await expect(confirm).toContainText("Esto le pone la marca «Sin fin» al juego. ¿Estás de acuerdo?");
    await confirm.getByRole("button", { name: "Aceptar" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Jugado", { exact: true })).toBeVisible();
    await expect(page.getByText(/^Sin fin/).filter({ visible: true }).first()).toBeVisible();
  });

  test("Completado en un juego sin fin", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto(gamePath);
    await changeStatus(page, "Jugado");
    await page.getByRole("button", { name: "Guardar como «Jugado»" }).click();
    await page.getByRole("dialog", { name: "Marca «Sin fin»" }).getByRole("button", { name: "Aceptar" }).click();
    await expect(page.getByRole("dialog", { name: "Cambiar estado" })).toBeHidden();

    const dialog = await changeStatus(page, "Completado");
    await dialog.getByRole("button", { name: "Guardar como «Completado»" }).click();
    const confirm = page.getByRole("dialog", { name: "Marca «Sin fin»" });
    await expect(confirm).toContainText("Esto le saca la marca «Sin fin» al juego. ¿Estás de acuerdo?");
    await confirm.getByRole("button", { name: "Cancelar" }).click();

    await expect(confirm).toBeHidden();
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByText("Jugado", { exact: true })).toBeVisible();
  });

  test("Completar al 100%", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto(gamePath);

    const dialog = await changeStatus(page, "Completado");
    await dialog.getByRole("checkbox", { name: "Lo completé al 100%" }).check();
    await dialog.getByRole("button", { name: "Guardar como «Completado»" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Completado · 100%")).toBeVisible();
    await page.goto("/library");
    await expect(gameCard(page, "Hollow Knight").getByText("Completado · 100%")).toBeVisible();
  });

  test("Salir de Completado", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto(gamePath);
    const first = await changeStatus(page, "Completado");
    await first.getByRole("checkbox", { name: "Lo completé al 100%" }).check();
    await first.getByRole("button", { name: "Guardar como «Completado»" }).click();
    await expect(page.getByText("Completado · 100%")).toBeVisible();

    const dialog = await changeStatus(page, "Jugando");
    await dialog.getByRole("button", { name: "Guardar como «Jugando»" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Jugando", { exact: true })).toBeVisible();
    await expect(page.getByText(/100%/)).toHaveCount(0);
  });

  test("Solo ocultos y el filtro por marcas", async ({ page }) => {
    await signInAsNewAccount(page);
    const hiddenPath = await addFromIgdb(page, "8bit", "8BitMMO");
    await page.goto(hiddenPath);
    await page.getByRole("button", { name: "Ocultar" }).click();
    await expect(page.getByRole("button", { name: "Volver a mostrar" })).toBeVisible();
    const hollowPath = await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto(hollowPath);
    const dialog = await changeStatus(page, "Completado");
    await dialog.getByRole("checkbox", { name: "Lo completé al 100%" }).check();
    await dialog.getByRole("button", { name: "Guardar como «Completado»" }).click();
    await expect(dialog).toBeHidden();
    await page.goto("/library");

    let filters = await openFilters(page);
    await filters.getByRole("group", { name: "Ocultos" }).getByRole("button", { name: "Solo ocultos" }).click();
    if (filters !== page) {
      await filters.getByRole("button", { name: /^Ver / }).click();
    }
    await expect(gameCard(page, "8BitMMO")).toBeVisible();
    await expect(gameCard(page, "Hollow Knight")).toHaveCount(0);

    filters = await openFilters(page);
    await filters.getByRole("group", { name: "Ocultos" }).getByRole("button", { name: "No mostrar" }).click();
    await filters.getByRole("button", { name: /^100%/ }).click();
    if (filters !== page) {
      await filters.getByRole("button", { name: /^Ver / }).click();
    }
    await expect(gameCard(page, "Hollow Knight")).toBeVisible();
    await expect(gameCard(page, "8BitMMO")).toHaveCount(0);
  });
});

test.describe("ocultos", () => {
  test("Ocultar un juego", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "8bit", "8BitMMO");
    await addCopy(page, gamePath, "Steam", "Comprado");

    await page.getByRole("button", { name: "Ocultar" }).click();
    await expect(page.getByRole("button", { name: "Volver a mostrar" })).toBeVisible();

    await page.goto("/library");
    await expect(gameCard(page, "8BitMMO")).toHaveCount(0);
    await expect(page.getByText("0 juegos en 0 tiendas")).toBeVisible();
  });
});

test.describe("accesibilidad de las pantallas con datos", () => {
  async function setupPaths(page: Parameters<typeof signInAsNewAccount>[0]): Promise<readonly string[]> {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, gamePath, "Steam", "Comprado");

    return ["/library", "/add/manual", gamePath];
  }

  test("zona táctil de 44 px con juegos", { tag: "@mobile" }, async ({ page }) => {
    const paths = await setupPaths(page);

    for (const path of paths) {
      await page.goto(path);

      const boxes = await measureInteractive(page, SLIDER);
      const tooSmall = boxes.filter(({ width, height }) => width < MIN_TOUCH_TARGET_PX || height < MIN_TOUCH_TARGET_PX);

      expect(tooSmall, `controles chicos en ${path}`).toEqual([]);
    }
  });

  test("ancho de 360 px con juegos", { tag: "@mobile" }, async ({ page }) => {
    const paths = await setupPaths(page);
    await page.setViewportSize(NARROW_VIEWPORT);

    for (const path of paths) {
      await page.goto(path);

      const { scrollWidth, viewportWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      const boxes = await measureInteractive(page, SLIDER);
      const outside = boxes.filter(({ left, right }) => left < 0 || right > viewportWidth);

      expect(scrollWidth, `desplazamiento horizontal en ${path}`).toBeLessThanOrEqual(viewportWidth);
      expect(outside, `controles fuera de la pantalla en ${path}`).toEqual([]);
    }
  });

  test("recorrido con tabulador con juegos", async ({ page }) => {
    const paths = await setupPaths(page);

    for (const path of paths) {
      await page.goto(path);
      await expectTabOrderAndVisibleFocus(page, path, SLIDER);
    }

    expect(paths).toHaveLength(3);
  });

  test("las ventanas emergentes cumplen la zona táctil y no se salen de la pantalla", { tag: "@mobile" }, async ({ page }) => {
    const [, , gamePath] = await setupPaths(page);
    await page.setViewportSize(NARROW_VIEWPORT);
    await page.goto(gamePath);

    for (const opener of ["Cambiar estado", "Agregar otra copia", "Ya no lo tengo", "Quitar de la biblioteca"]) {
      await page.getByRole("button", { name: opener, exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      const boxes = await dialog.locator("a:visible, button:visible, input:visible, select:visible").evaluateAll(
        (elements) =>
          elements.map((element) => {
            const { left, right, width, height } = element.getBoundingClientRect();
            return { label: element.getAttribute("aria-label") ?? element.textContent ?? "", left, right, width, height };
          }),
      );
      const tooSmall = boxes.filter(({ width, height }) => width < MIN_TOUCH_TARGET_PX || height < MIN_TOUCH_TARGET_PX);
      const outside = boxes.filter(({ left, right }) => left < 0 || right > NARROW_VIEWPORT.width);

      expect(tooSmall, `controles chicos en «${opener}»`).toEqual([]);
      expect(outside, `controles fuera de pantalla en «${opener}»`).toEqual([]);

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
  });
});

test.describe("agregar con copias y puntaje", () => {
  const CIVILIZATION = "Sid Meier's Civilization VI";

  test("Agregar con dos copias", async ({ page }) => {
    await signInAsNewAccount(page);
    const dialog = await openIgdbForm(page, "sid meier", CIVILIZATION);
    await dialog.getByRole("button", { name: "Agregar una copia" }).click();
    const first = dialog.getByRole("group", { name: "Copia 1" });
    await first.getByRole("combobox", { name: "Tienda" }).selectOption({ label: "Epic Games" });
    await first.getByRole("button", { name: "Gratis", exact: true }).click();
    await dialog.getByRole("button", { name: "Agregar otra copia" }).click();
    await dialog.getByRole("group", { name: "Copia 2" }).getByRole("combobox", { name: "Tienda" }).selectOption({ label: "Steam" });

    await saveIgdbForm(page, dialog, CIVILIZATION);

    await page.goto("/library");
    const card = gameCard(page, CIVILIZATION);
    await expect(card.getByText("Epic Games · Gratis")).toBeVisible();
    await expect(card.getByText("Steam", { exact: true })).toBeVisible();
    await expect(card.getByText("Backlog")).toBeVisible();
  });

  test("Agregar con puntaje", async ({ page }) => {
    await signInAsNewAccount(page);
    const dialog = await openIgdbForm(page, "hades", "Hades");
    await dialog.getByRole("textbox", { name: "Puntaje" }).fill("9.5");

    const gamePath = await saveIgdbForm(page, dialog, "Hades");

    await page.goto(gamePath);
    await expect(page.getByRole("textbox", { name: "Puntaje" })).toHaveValue("9.5");
  });

  test("la ventana de alta cumple la zona táctil y no se sale de la pantalla", { tag: "@mobile" }, async ({ page }) => {
    await signInAsNewAccount(page);
    await page.setViewportSize(NARROW_VIEWPORT);
    const dialog = await openIgdbForm(page, "hades", "Hades");
    await dialog.getByRole("button", { name: "Agregar una copia" }).click();
    await dialog.getByRole("button", { name: "Otro", exact: true }).click();

    const boxes = await dialog.locator("a:visible, button:visible, input:visible, select:visible").evaluateAll((elements) =>
      elements.map((element) => {
        const { left, right, width, height } = element.getBoundingClientRect();
        return { label: element.getAttribute("aria-label") ?? element.textContent ?? "", left, right, width, height };
      }),
    );
    const tooSmall = boxes.filter(({ width, height }) => width < MIN_TOUCH_TARGET_PX || height < MIN_TOUCH_TARGET_PX);
    const outside = boxes.filter(({ left, right }) => left < 0 || right > NARROW_VIEWPORT.width);

    expect(tooSmall).toEqual([]);
    expect(outside).toEqual([]);
  });
});
