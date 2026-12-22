import { expect, type Locator, type Page, test } from "@playwright/test";

import { resumeDatabase, stallDatabase } from "./support/database.ts";
import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import {
  addCopy,
  addFromIgdb,
  addWithStatus,
  closeFilter,
  filterOption,
  gameCard,
  openFilter,
  openIgdbForm,
  saveIgdbForm,
  seedLibrary,
} from "./support/library.ts";
import { goOffline } from "./support/offline.ts";
import { signInAsNewAccount } from "./support/session.ts";

const MANY_GAMES = 214;
const HUNDREDS_OF_GAMES = 405;
const es = translator("es");
const en = translator("en");
const NARROWEST_PHONE = { width: 360, height: 800 };
const PLAYING = es("status.defaults.playing");
const PAUSED = es("status.defaults.paused");
const TRIED = es("status.defaults.tried");
const IN_PROGRESS = es("status.groups.in_progress");
const DROPPED = es("status.groups.dropped");

/** «Dejado 3»: el grupo, con la cantidad que tenga. */
function statusGroup(page: Page, name: string): Locator {
  return page.getByRole("group", { name: es("filters.statusGroups") }).getByRole("button", { name });
}

function statusRow(page: Page, group: string): Locator {
  return page.getByRole("group", { name: es("filters.statusesOf", { group }) });
}

async function expectGames(page: Page, titles: readonly string[]): Promise<void> {
  await expect(page.getByRole("article")).toHaveCount(titles.length);

  for (const title of titles) {
    await expect(gameCard(page, title)).toBeVisible();
  }
}

test.describe("estados de varios grupos", { tag: "@desktop" }, () => {
  test.beforeEach(async ({ page }) => {
    await signInAsNewAccount(page);
    await addWithStatus(page, "hades", "Hades", TRIED);
    await addWithStatus(page, "celeste", "Celeste", PAUSED);
    await addWithStatus(page, "frost", "Frostpunk", PLAYING);
    await page.goto("/library");
  });

  test("Estados de dos grupos", async ({ page }) => {
    await statusGroup(page, DROPPED).click();
    await statusRow(page, DROPPED).getByRole("button", { name: `${TRIED} 1` }).click();
    await statusGroup(page, IN_PROGRESS).click();

    await statusRow(page, IN_PROGRESS).getByRole("button", { name: `${PAUSED} 1` }).click();

    await expectGames(page, ["Hades", "Celeste"]);
    await expect(statusRow(page, IN_PROGRESS).getByText(es("filters.also"), { exact: true })).toBeVisible();
    await expect(
      statusRow(page, IN_PROGRESS).getByRole("button", { name: es("filters.remove", { name: TRIED }) }),
    ).toBeVisible();
  });

  test("Abrir otro grupo con un estado elegido", async ({ page }) => {
    await statusGroup(page, DROPPED).click();
    await statusRow(page, DROPPED).getByRole("button", { name: `${TRIED} 1` }).click();

    await statusGroup(page, IN_PROGRESS).click();

    const row = statusRow(page, IN_PROGRESS);
    await expect(row.getByRole("button", { name: `${PLAYING} 1` })).toHaveAttribute("aria-pressed", "false");
    await expect(row.getByRole("button", { name: `${PAUSED} 1` })).toHaveAttribute("aria-pressed", "false");
    await expectGames(page, ["Hades"]);
  });

  test("Sacar un estado de otro grupo", async ({ page }) => {
    await statusGroup(page, DROPPED).click();
    await statusRow(page, DROPPED).getByRole("button", { name: `${TRIED} 1` }).click();
    await statusGroup(page, IN_PROGRESS).click();
    await statusRow(page, IN_PROGRESS).getByRole("button", { name: `${PAUSED} 1` }).click();

    await page.getByRole("button", { name: es("filters.remove", { name: TRIED }) }).click();

    await expectGames(page, ["Celeste"]);
    await expect(page.getByText(es("filters.also"), { exact: true })).toHaveCount(0);
  });

  test("Cambiar de grupo sin estados elegidos", async ({ page }) => {
    await statusGroup(page, DROPPED).click();
    await expectGames(page, ["Hades"]);

    await statusGroup(page, IN_PROGRESS).click();

    await expectGames(page, ["Celeste", "Frostpunk"]);
  });

  test("Sumar un grupo entero", async ({ page }) => {
    await statusGroup(page, DROPPED).click();
    await statusRow(page, DROPPED).getByRole("button", { name: `${TRIED} 1` }).click();
    await statusGroup(page, IN_PROGRESS).click();

    await page.getByRole("button", { name: es("filters.wholeGroup", { group: IN_PROGRESS }) }).click();

    await expectGames(page, ["Hades", "Celeste", "Frostpunk"]);
  });

  test("al volver de una ficha se ven los mismos estados y el mismo grupo abierto", async ({ page }) => {
    await statusGroup(page, DROPPED).click();
    await statusRow(page, DROPPED).getByRole("button", { name: `${TRIED} 1` }).click();
    await statusGroup(page, IN_PROGRESS).click();
    await page.getByRole("link", { name: es("library.card.open", { title: "Hades" }) }).click();
    await page.waitForURL("**/games/**");

    await page.goBack();

    await expect(statusRow(page, IN_PROGRESS)).toBeVisible();
    await expectGames(page, ["Hades"]);
  });
});

/** El botón «Filtros» del celu, con el número de filtros activos si hay alguno. */
function filtersButton(page: Page, count = ""): Locator {
  return page.getByRole("button", { name: `${es("filters.title")} ${count}`.trim(), exact: true });
}

function sortButton(page: Page): Locator {
  return page.getByRole("button", { name: new RegExp(`^${es("library.sort.label")}:`) });
}

function filterSection(sheet: Locator, title: string): Locator {
  return sheet.locator("section").filter({ has: sheet.page().getByRole("heading", { name: title }) });
}

test.describe("filtros en la PC", { tag: "@desktop" }, () => {
  test("Un filtro en la PC", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "celeste", "Celeste");
    await addFromIgdb(page, "hollow", "Hollow Knight");
    await page.goto("/library");
    const menu = await openFilter(page, "duration");

    await menu.getByRole("button", { name: es("filters.presets.from5to15") }).click();

    await expect(menu).toBeVisible();
    await expect(menu.getByLabel(es("filters.from"))).toHaveValue("5");
    await expect(menu.getByLabel(es("filters.to"))).toHaveValue("15");
    await expectGames(page, ["Celeste"]);
  });

  test("elegir el orden con el teclado aplica, cierra y vuelve al botón", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await addFromIgdb(page, "celeste", "Celeste");
    await page.goto("/library");
    await expect(page.getByRole("article").first()).toContainText("Celeste");
    await sortButton(page).focus();

    await page.keyboard.press("Enter");
    await expect(page.getByRole("radio", { name: es("library.sort.options.recent") })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("radio", { name: es("library.sort.options.title") })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(sortButton(page)).toBeFocused();
    await expect(sortButton(page)).toContainText(es("library.sort.options.title"));
    await page.reload();
    await expect(sortButton(page)).toContainText(es("library.sort.options.title"));
  });
});

test.describe("filtros en el celu", { tag: "@mobile" }, () => {
  test("Pantalla de filtros del celu", async ({ page }) => {
    await signInAsNewAccount(page);
    await addWithStatus(page, "hades", "Hades", TRIED);
    await addWithStatus(page, "celeste", "Celeste", PAUSED);
    await addWithStatus(page, "frost", "Frostpunk", PLAYING);
    await page.goto("/library");
    const sheet = await openFilter(page, "more");
    await expect(sheet.getByRole("button", { name: es("filters.seeGames", { count: 3 }) })).toBeVisible();

    await filterOption(sheet, TRIED).click();
    await filterOption(sheet, PAUSED).click();
    await sheet.getByRole("button", { name: es("filters.seeGames", { count: 2 }) }).click();

    await expect(sheet).toBeHidden();
    await expectGames(page, ["Hades", "Celeste"]);
  });

  test("Los mismos filtros en el celu", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, gamePath, "Steam", es("copy.kinds.purchased"));
    await page.getByRole("button", { name: es("game.tags.add"), exact: true }).click();
    await page.getByRole("textbox", { name: es("game.tags.input") }).fill("Narrativo");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("list", { name: es("game.tags.label"), exact: true })).toContainText("Narrativo");
    await page.goto("/library");

    const sheet = await openFilter(page, "more");

    await expect(sheet.getByRole("textbox", { name: es("library.search") })).toBeVisible();
    await expect(filterSection(sheet, es("filters.questions.status")).getByRole("button")).not.toHaveCount(0);
    await expect(filterSection(sheet, es("filters.questions.store")).getByRole("button", { name: "Steam 1" })).toBeVisible();
    await expect(filterSection(sheet, es("filters.questions.kind")).getByRole("button")).not.toHaveCount(0);

    for (const range of ["duration", "played", "score"] as const) {
      const section = filterSection(sheet, es(`filters.questions.${range}`));
      await expect(section.getByLabel(es("filters.from"))).toBeVisible();
      await expect(section.getByLabel(es("filters.to"))).toBeVisible();
    }

    await expect(filterSection(sheet, es("filters.names.tags")).getByRole("button", { name: "Narrativo 1" })).toBeVisible();
    await expect(filterSection(sheet, es("filters.marks.title")).getByRole("button")).not.toHaveCount(0);
    await expect(filterSection(sheet, es("filters.hidden.title")).getByRole("radio")).toHaveCount(3);
  });

  test("Cuántos filtros hay en el celu", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, gamePath, "Steam", es("copy.kinds.purchased"));
    await page.goto("/library");
    await expect(filtersButton(page)).toBeVisible();
    const sheet = await openFilter(page, "more");

    await filterOption(sheet, "Steam 1").click();
    await filterOption(sheet, new RegExp(`^${es("filters.marks.endless")}`)).click();
    await closeFilter(page, sheet);

    await expect(filtersButton(page, "2")).toBeVisible();
  });

  test("Ordenar por puntaje en el celu", async ({ page }) => {
    await signInAsNewAccount(page);
    const form = await openIgdbForm(page, "hades", "Hades");
    await form.getByRole("textbox", { name: es("game.score.input") }).fill("9.8");
    await saveIgdbForm(page, form, "Hades");
    await addFromIgdb(page, "celeste", "Celeste");
    await page.goto("/library");
    await expect(page.getByRole("article").first()).toContainText("Celeste");

    await sortButton(page).click();
    await page
      .getByRole("dialog", { name: es("library.sort.label") })
      .getByRole("radio", { name: es("library.sort.options.score") })
      .click();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("article").first()).toContainText("Hades");
    await expect(sortButton(page)).toContainText(es("library.sort.short.score"));
  });
});

test.describe("la barra fija", () => {
  async function scrollToMiddle(page: Page): Promise<void> {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { level: 1, name: es("library.title") })).not.toBeInViewport();
  }

  /** Los controles tocan lo que está fijo arriba, sin dejar un hueco ni quedar tapados. */
  async function expectBelowTheTop(page: Page, control: Locator): Promise<void> {
    await expect
      .poll(async () => {
        const banner = await page.getByRole("banner").boundingBox();
        const box = await control.boundingBox();
        return (box?.y ?? 0) - ((banner?.y ?? 0) + (banner?.height ?? 0));
      })
      .toBeGreaterThanOrEqual(0);
    await expect(control).toBeInViewport({ ratio: 1 });
  }

  test("Al bajar con muchos juegos", { tag: "@desktop" }, async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_GAMES);

    await scrollToMiddle(page);

    await expectBelowTheTop(page, statusGroup(page, DROPPED));
    await expectBelowTheTop(page, page.getByRole("button", { name: es("filters.names.store") }));
  });

  test("Al bajar en la lista del celu", { tag: "@mobile" }, async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_GAMES);

    await scrollToMiddle(page);

    await expectBelowTheTop(page, filtersButton(page));
    await expectBelowTheTop(page, sortButton(page));
    await expectBelowTheTop(page, page.getByRole("button", { name: es("library.select") }));
  });

  test("queda debajo de la franja sin conexión, que aparece con la pantalla abierta", async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_GAMES);
    await scrollToMiddle(page);

    await goOffline(page);

    await expect(page.getByText(/^Sin conexión/)).toBeVisible();
    await expectBelowTheTop(page, sortButton(page));
  });
});

test.describe("un renglón de estados", { tag: "@desktop" }, () => {
  const MANY_STATUSES = 20;
  const LAST_STATUS = "Motivo propio 20";

  function moreStatuses(page: Page): Locator {
    return page.getByRole("button", { name: es("filters.moreStatuses") });
  }

  test.beforeEach(async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, MANY_STATUSES, { droppedStatuses: MANY_STATUSES });
    await statusGroup(page, DROPPED).click();
  });

  test("Veinte estados en Dejado", async ({ page }) => {
    const statuses = statusRow(page, DROPPED).getByRole("button", { name: /^Motivo propio/ });
    await expect(moreStatuses(page)).toBeVisible();

    const shown = await statuses.count();

    expect(shown).toBeGreaterThan(0);
    await expect(moreStatuses(page)).toContainText(String(MANY_STATUSES - shown));
    const first = await statuses.first().boundingBox();
    expect((await moreStatuses(page).boundingBox())?.y).toBe(first?.y);
    await expectNoHorizontalScroll(page, "Mis juegos con veinte estados");
  });

  test("Elegir uno de «Más estados»", async ({ page }) => {
    await expect(statusRow(page, DROPPED).getByRole("button", { name: LAST_STATUS })).toHaveCount(0);
    await moreStatuses(page).click();
    const menu = page.getByRole("dialog", { name: es("filters.moreStatusesOf", { group: DROPPED }) });
    await menu.getByRole("textbox", { name: es("filters.find.status") }).fill("propio 20");

    await menu.getByRole("button", { name: LAST_STATUS }).click();

    await expect(menu).toBeHidden();
    await expect(statusRow(page, DROPPED).getByRole("button", { name: LAST_STATUS })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("article")).toHaveCount(1);
  });
});

test.describe("los elegidos que no entran en el renglón", { tag: "@desktop" }, () => {
  const STATUSES_PER_GROUP = 20;
  const CHOSEN = 12;
  const FINISHED = es("status.groups.finished");
  const MORE_STATUSES = es("filters.moreStatuses");

  /** Elige los estados propios `1` a `count` del grupo `name`, y después abre `open`. */
  async function openWithChosen(page: Page, name: string, count: number, open: string): Promise<void> {
    await page.goto("/library");
    await statusGroup(page, name).click();
    const row = statusRow(page, name);

    for (let number = 1; number <= count; number += 1) {
      const status = row.getByRole("button", { name: new RegExp(`propio ${String(number).padStart(2, "0")}`) });

      if ((await status.count()) === 0) {
        await row.getByRole("button", { name: MORE_STATUSES }).click();
        const menu = page.getByRole("dialog", { name: es("filters.moreStatusesOf", { group: name }) });
        await menu.getByRole("button", { name: new RegExp(`propio ${String(number).padStart(2, "0")}`) }).click();
        await expect(menu).toBeHidden();
      } else {
        await status.click();
      }
    }

    if (open !== name) {
      await statusGroup(page, open).click();
    }
  }

  function andMore(page: Page): Locator {
    return page.getByRole("button", { name: /^y \d+ más$/ });
  }

  /** Todo lo que se ve del renglón está a la misma altura. */
  async function expectOneRow(row: Locator): Promise<void> {
    const boxes = await Promise.all((await row.getByRole("button").all()).map((button) => button.boundingBox()));
    expect(new Set(boxes.map((box) => box?.y)).size).toBe(1);
  }

  test.beforeEach(async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await seedLibrary(page, account, 2 * STATUSES_PER_GROUP, {
      droppedStatuses: STATUSES_PER_GROUP,
      finishedStatuses: STATUSES_PER_GROUP,
    });
  });

  test("Muchos elegidos en el grupo abierto", async ({ page }) => {
    await openWithChosen(page, DROPPED, CHOSEN, DROPPED);

    const row = statusRow(page, DROPPED);
    const shown = await row.getByRole("button", { name: /propio/, pressed: true }).count();
    const more = row.getByRole("button", { name: MORE_STATUSES });
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(CHOSEN);
    await expect(more).toHaveAttribute("data-active", "true");
    await expectOneRow(row);
    await more.click();
    const menu = page.getByRole("dialog", { name: es("filters.moreStatusesOf", { group: DROPPED }) });
    await expect(menu.getByRole("button", { pressed: true })).toHaveCount(CHOSEN - shown);
    await expect(page.getByRole("article")).toHaveCount(CHOSEN);
  });

  test("Muchos elegidos en otro grupo", async ({ page }) => {
    await openWithChosen(page, DROPPED, CHOSEN, IN_PROGRESS);

    const row = statusRow(page, IN_PROGRESS);
    const shown = await row.getByRole("button", { name: /^Quitar el filtro/ }).count();
    expect(shown).toBeGreaterThan(0);
    await expect(andMore(page)).toHaveText(es("filters.moreSelected", { count: CHOSEN - shown }));
    await expectOneRow(row);
    await andMore(page).click();
    const menu = page.getByRole("dialog", { name: es("filters.moreSelectedLabel") });
    await menu.getByRole("button").first().click();
    await expect(menu.getByRole("button")).toHaveCount(CHOSEN - shown - 1);
    await expect(page.getByRole("article")).toHaveCount(CHOSEN - 1);
  });

  test("Los dos lados llenos", async ({ page }) => {
    await openWithChosen(page, DROPPED, CHOSEN, FINISHED);

    const row = statusRow(page, FINISHED);
    const [box, also] = await Promise.all([row.boundingBox(), row.getByText(es("filters.also"), { exact: true }).boundingBox()]);
    await expect(row.getByRole("button", { name: MORE_STATUSES })).toBeVisible();
    await expect(andMore(page)).toBeVisible();
    await expectOneRow(row);
    // Cada lado llega hasta cerca de la mitad: le puede faltar, como mucho, lo que mide el estado que no entró.
    const middle = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    expect(Math.abs((also?.x ?? 0) - middle)).toBeLessThan(170);
    await expectNoHorizontalScroll(page, "Mis juegos con los dos lados llenos");
  });
});

/** Si el texto de adentro de un campo vacío entra sin cortarse. */
async function placeholderFits(field: Locator): Promise<boolean> {
  return field.evaluate((input: HTMLInputElement) => {
    const style = getComputedStyle(input);
    const edges = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth];
    const room = edges.reduce((width, edge) => width - Number.parseFloat(edge), input.getBoundingClientRect().width);
    const context = document.createElement("canvas").getContext("2d");

    if (!context) {
      return false;
    }

    context.font = style.font;
    return context.measureText(input.placeholder).width <= room;
  });
}

async function middleOf(area: Locator): Promise<number> {
  const box = await area.boundingBox();
  return (box?.y ?? 0) + (box?.height ?? 0) / 2;
}

/** Con cantidades de tres cifras en los grupos, el campo entra entero en su mismo renglón. */
async function expectWholeTitleField(page: Page, t: typeof es): Promise<void> {
  const field = page.getByRole("textbox", { name: t("library.search") });
  const groups = page.getByRole("group", { name: t("filters.statusGroups") });
  await expect(page.getByRole("article")).toHaveCount(HUNDREDS_OF_GAMES);

  for (const width of [1024, 1032]) {
    await page.setViewportSize({ width, height: 768 });

    await expect.poll(() => placeholderFits(field), { message: `el texto entero a ${width} px` }).toBe(true);
    await expect
      .poll(async () => (await middleOf(field)) - (await middleOf(groups)), { message: `en el renglón de los grupos a ${width} px` })
      .toBeCloseTo(0, 0);
    await expectNoHorizontalScroll(page, `Mis juegos a ${width} px`);
  }
}

test("El campo del título en una ventana mediana", { tag: "@desktop" }, async ({ page }) => {
  const account = await signInAsNewAccount(page);

  await seedLibrary(page, account, HUNDREDS_OF_GAMES, { droppedStatuses: 1, finishedStatuses: 1 });

  await expectWholeTitleField(page, es);
});

test("en una ventana de 1024 px entra todo, y lo que falta en la barra está en «Más filtros»", { tag: "@desktop" }, async ({ page }) => {
  await signInAsNewAccount(page);
  const gamePath = await addFromIgdb(page, "hades", "Hades");
  await addCopy(page, gamePath, "Steam", es("copy.kinds.purchased"));
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/library");
  const store = await openFilter(page, "store");
  await filterOption(store, "Steam 1").click();
  await closeFilter(page, store);
  const bar = page.getByRole("button", { name: es("filters.names.more") });

  await bar.click();

  await expectNoHorizontalScroll(page, "Mis juegos a 1024 px");
  await expect(page.getByRole("button", { name: `${es("filters.names.store")}: Steam` })).toBeVisible();
  const more = page.getByRole("dialog", { name: es("filters.names.more") });

  for (const filter of ["kind", "duration", "played", "score"] as const) {
    const pill = page.getByRole("button", { name: es(`filters.names.${filter}`), exact: true });
    const section = more.getByRole("heading", { name: es(`filters.questions.${filter}`) });
    await expect(pill.or(section)).toBeVisible();
  }
});

test.describe("una ventana mediana en inglés", { tag: ["@desktop", "@i18n"] }, () => {
  test.use({ locale: "es-AR" });

  test("El campo del título en una ventana mediana, en inglés", async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await switchToEnglish(page);

    await seedLibrary(page, account, HUNDREDS_OF_GAMES, { droppedStatuses: 1, finishedStatuses: 1 });

    await expectWholeTitleField(page, en);
  });
});

test.describe("Mis juegos en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test.beforeEach(async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, gamePath, "Steam", es("copy.kinds.purchased"));
    await switchToEnglish(page);
  });

  test("la barra y sus menús, en inglés", { tag: "@desktop" }, async ({ page }) => {
    await page.goto("/library");
    await page
      .getByRole("group", { name: en("filters.statusGroups") })
      .getByRole("button", { name: en("status.groups.not_started") })
      .click();
    await expect(page.getByRole("group", { name: en("filters.statusesOf", { group: en("status.groups.not_started") }) })).toBeVisible();

    for (const filter of ["store", "kind", "duration", "played", "score", "more"] as const) {
      const name = en(`filters.names.${filter}`);
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByRole("dialog", { name })).toBeVisible();
      await expectNoSpanish(page, `el filtro «${name}»`);
      await page.keyboard.press("Escape");
    }

    await page.getByRole("button", { name: en("library.sort.button", { option: en("library.sort.options.recent") }) }).click();
    await expect(page.getByRole("radio", { name: en("library.sort.options.score") })).toBeVisible();
    await expectNoSpanish(page, "el orden");
    await expectNoHorizontalScroll(page, "Mis juegos en inglés");
  });

  test("la hoja de filtros y la del orden, en inglés y a 360 px", { tag: "@mobile" }, async ({ page }) => {
    await page.setViewportSize(NARROWEST_PHONE);
    await page.goto("/library");
    await page.getByRole("button", { name: en("filters.title") }).click();
    const sheet = page.getByRole("dialog", { name: en("filters.title") });
    await expect(sheet.getByRole("heading", { name: en("filters.questions.status") })).toBeVisible();
    await expectNoSpanish(page, "la hoja de filtros");
    await expectNoHorizontalScroll(page, "la hoja de filtros");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: en("library.sort.button", { option: en("library.sort.options.recent") }) }).click();

    await expect(page.getByRole("radio", { name: en("library.sort.options.score") })).toBeVisible();
    await expectNoSpanish(page, "la hoja del orden");
    await expectNoHorizontalScroll(page, "la hoja del orden");
  });
});

test("eligiendo juegos en el celu, la acción ocupa el lugar de la barra de secciones", { tag: "@mobile" }, async ({ page }) => {
  await signInAsNewAccount(page);
  await addFromIgdb(page, "hades", "Hades");
  await page.goto("/library");
  const sections = page.getByRole("navigation").getByRole("link", { name: es("nav.sections.import") });
  await expect(sections).toBeVisible();

  await page.getByRole("button", { name: es("library.select") }).click();
  await page.getByRole("button", { name: es("library.card.select", { title: "Hades" }) }).click();

  await expect(sections).toBeHidden();
  const hide = page.getByRole("button", { name: es("library.selection.mark") });
  await expect(hide).toBeEnabled();
  expect((await hide.boundingBox())?.width).toBe(page.viewportSize()?.width);
  await page.getByRole("button", { name: es("common.cancel") }).click();
  await expect(sections).toBeVisible();
});

test("Combinación vacía", async ({ page }) => {
  await signInAsNewAccount(page);
  await addFromIgdb(page, "hades", "Hades");
  await page.goto("/library?q=no-existe");
  await expect(page.getByText(es("library.noResults"))).toBeVisible();
  // El de la barra se va: en la pantalla no hay dos controles que hagan lo mismo.
  const clear = page.getByRole("button", { name: es("library.clearFilters") });
  await expect(clear).toHaveCount(1);

  await clear.click();

  await expect(page.getByRole("article")).toHaveCount(1);
});

test.describe("mientras cargan los juegos", () => {
  // Con la base trabada los pedidos tardan en vencer.
  test.describe.configure({ timeout: 90_000 });

  test.afterEach(async () => {
    await resumeDatabase();
  });

  /** Va a Mis juegos desde Suscripciones, con la base sin responder. */
  async function openLibraryWhileStuck(page: Page): Promise<Locator> {
    await signInAsNewAccount(page);
    await page.goto("/subscriptions");
    await stallDatabase(page);
    await page.getByRole("link", { name: es("nav.sections.library"), exact: true }).filter({ visible: true }).click();
    const loading = page.locator('[aria-busy="true"]');
    await expect(loading).toBeVisible();
    return loading;
  }

  test("Conexión lenta", async ({ page }) => {
    const loading = await openLibraryWhileStuck(page);

    await expect(loading.getByRole("status")).toHaveText(es("library.loading.tip"));
    await expect(loading.getByRole("status").locator("svg")).toBeVisible();
    await expect(loading.locator("[data-placeholder]").first()).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: es("library.title") })).toBeVisible();
    await expectNoHorizontalScroll(page, "la carga de Mis juegos");
  });

  test("con «reducir movimiento», los bloques quedan quietos", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const loading = await openLibraryWhileStuck(page);

    const running = await loading.evaluate((element) => element.getAnimations({ subtree: true }).length);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const withMotion = await loading.evaluate((element) => element.getAnimations({ subtree: true }).length);

    expect(running).toBe(0);
    expect(withMotion).toBeGreaterThan(0);
  });
});
