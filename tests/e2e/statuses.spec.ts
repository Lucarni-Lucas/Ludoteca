import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addManualGame, gameCard, openIgdbForm, saveIgdbForm } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const MIN_TOUCH_TARGET_PX = 44;
const en = translator("en");
// Crear un estado refresca toda la app: el aviso puede tardar más que lo común.
const CREATE_TIMEOUT_MS = 15_000;
const IN_PROGRESS_NAMES = /^(Rejugando|Jugando|En pausa)$/;

function toast(page: Page, text: string): Locator {
  return page.getByRole("status").filter({ hasText: text });
}

function group(page: Page, name: string): Locator {
  return page.getByRole("region", { name });
}

/** Agrega un juego del IGDB falso con el estado elegido y devuelve la ruta de su ficha. */
async function addWithStatus(page: Page, query: string, title: string, status: string): Promise<string> {
  const dialog = await openIgdbForm(page, query, title);
  await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: status });
  return saveIgdbForm(page, dialog, title);
}

async function openStatuses(page: Page): Promise<void> {
  await page.goto("/settings/statuses");
  await expect(page.getByRole("heading", { name: "Tus estados" })).toBeVisible();
}

async function createStatus(page: Page, groupName: string, name: string): Promise<void> {
  await page.getByRole("button", { name: `Nuevo estado en «${groupName}»` }).click();
  const dialog = page.getByRole("dialog", { name: `Nuevo estado en «${groupName}»` });
  await dialog.getByRole("textbox", { name: "Nombre" }).fill(name);
  await dialog.getByRole("button", { name: "Crear estado" }).click();
  await expect(dialog).toBeHidden();
  await expect(toast(page, `Creaste «${name}»`)).toBeVisible({ timeout: CREATE_TIMEOUT_MS });
}

async function openStatusDialog(page: Page, gamePath: string): Promise<Locator> {
  await page.goto(gamePath);
  await page.getByRole("button", { name: "Cambiar estado" }).click();
  const dialog = page.getByRole("dialog", { name: "Cambiar estado" });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function changeStatus(page: Page, gamePath: string, status: string): Promise<void> {
  const dialog = await openStatusDialog(page, gamePath);
  await dialog.getByRole("button", { name: status, exact: true }).click();
  await dialog.getByRole("button", { name: `Guardar como «${status}»` }).click();
  await expect(dialog).toBeHidden();
}

/** Los estados de En curso que ofrece el diálogo, en orden: cada botón dice el estado y, debajo, qué significa. */
async function inProgressOffered(dialog: Locator): Promise<string[]> {
  const names = await dialog.getByRole("button", { name: IN_PROGRESS_NAMES }).allInnerTexts();
  return names.map((name) => name.split("\n")[0].trim());
}

test.describe("estados propios", () => {
  test("Renombrar «Quiero jugarlo»", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addWithStatus(page, "hades", "Hades", "Quiero jugarlo");
    await openStatuses(page);
    const input = page.getByRole("textbox", { name: "Nombre de Quiero jugarlo" });

    await input.fill("Lo próximo");
    await input.press("Enter");

    await expect(toast(page, "Estado renombrado")).toBeVisible();
    await page.goto("/library");
    await expect(gameCard(page, "Hades")).toContainText("Lo próximo");
    await page.goto(gamePath);
    await expect(page.getByText("Lo próximo", { exact: true }).first()).toBeVisible();
  });

  test("Estado «Rejugando»", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addWithStatus(page, "hades", "Hades", "Jugando");
    await openStatuses(page);

    await createStatus(page, "En curso", "Rejugando");

    const names = await group(page, "En curso").getByRole("textbox").evaluateAll((inputs) =>
      inputs.map((input) => (input as HTMLInputElement).value),
    );
    expect(names).toEqual(["Jugando", "En pausa", "Rejugando"]);
    await expect(group(page, "En curso").getByText("TUYO")).toBeVisible();
    await changeStatus(page, gamePath, "Rejugando");
    await expect(page.getByText("Rejugando", { exact: true }).first()).toBeVisible();
  });

  test("Orden en el selector de estado", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addWithStatus(page, "hades", "Hades", "Backlog");
    await openStatuses(page);
    await createStatus(page, "En curso", "Rejugando");

    await page.getByRole("button", { name: "Subir Rejugando" }).click();
    await expect(page.getByRole("button", { name: "Bajar Rejugando" })).toBeEnabled();
    await page.getByRole("button", { name: "Subir Rejugando" }).click();
    await expect(page.getByRole("button", { name: "Subir Rejugando" })).toBeDisabled();

    const dialog = await openStatusDialog(page, gamePath);
    expect(await inProgressOffered(dialog)).toEqual(["Rejugando", "Jugando", "En pausa"]);
  });

  test("Orden en los filtros", { tag: "@desktop" }, async ({ page }) => {
    await signInAsNewAccount(page);
    await addWithStatus(page, "hades", "Hades", "Jugando");
    await openStatuses(page);

    await page.getByRole("button", { name: "Bajar Jugando" }).click();
    await expect(page.getByRole("button", { name: "Subir Jugando" })).toBeEnabled();

    await page.goto("/library");
    const pills = await page.getByRole("button", { name: /^(Jugando|En pausa) \d+$/ }).allInnerTexts();
    expect(pills.map((pill) => pill.split(/\s/).filter((word) => word !== "" && !/^\d+$/.test(word)).join(" "))).toEqual(["En pausa", "Jugando"]);
  });

  test("Desactivar «Lo probé»", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addWithStatus(page, "hades", "Hades", "Lo probé");
    const celeste = await addWithStatus(page, "celeste", "Celeste", "Backlog");
    await openStatuses(page);

    await page.getByRole("button", { name: "Desactivar Lo probé" }).click();

    await expect(toast(page, "«Lo probé» quedó desactivado")).toBeVisible();
    await expect(page.getByRole("button", { name: "Desactivar Lo probé" })).toHaveAttribute("aria-pressed", "true");
    const other = await openStatusDialog(page, celeste);
    await expect(other.getByRole("button", { name: "Lo probé", exact: true })).toHaveCount(0);
    const own = await openStatusDialog(page, hades);
    await expect(own.getByRole("button", { name: "Lo probé", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("Estado en uso", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addWithStatus(page, "hades", "Hades", "Backlog");
    const celeste = await addWithStatus(page, "celeste", "Celeste", "Backlog");
    await openStatuses(page);
    await createStatus(page, "En curso", "Rejugando");
    await changeStatus(page, hades, "Rejugando");
    await changeStatus(page, celeste, "Rejugando");
    await openStatuses(page);

    await page.getByRole("button", { name: "Borrar Rejugando" }).click();
    const confirm = page.getByRole("dialog", { name: "Borrar «Rejugando»" });
    await confirm.getByRole("button", { name: "Borrar" }).click();

    await expect(confirm.getByText("Primero pasá estos 2 juegos a otro estado")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("textbox", { name: "Nombre de Rejugando" })).toBeVisible();
  });

  test("no tiene desplazamiento horizontal a 360 px", async ({ page }) => {
    await signInAsNewAccount(page);
    await openStatuses(page);
    await createStatus(page, "En curso", "Un estado con un nombre largo");
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });

    await page.reload();

    await expect(page.getByText("TUYO")).toBeVisible();
    await expectNoHorizontalScroll(page, "Ajustes › Estados y motivos");
  });
});

test.describe("estados propios en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("crea y desactiva estados en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);
    await page.goto("/settings/statuses");
    const inProgress = en("status.groups.in_progress");

    await page.getByRole("button", { name: en("settings.statuses.add", { group: inProgress }) }).click();
    const dialog = page.getByRole("dialog", { name: en("settings.statuses.add", { group: inProgress }) });
    await dialog.getByRole("textbox", { name: en("settings.statuses.newName") }).fill("Replaying");
    await expectNoSpanish(page, "el diálogo de estado nuevo");
    await dialog.getByRole("button", { name: en("settings.statuses.create") }).click();
    await expect(toast(page, en("settings.statuses.created", { name: "Replaying" }))).toBeVisible({ timeout: CREATE_TIMEOUT_MS });
    const tried = en("status.defaults.tried");
    await page.getByRole("button", { name: en("settings.statuses.deactivate", { name: tried }) }).click();

    await expect(toast(page, en("settings.statuses.deactivated", { name: tried }))).toBeVisible();
    await expect(page.getByRole("textbox", { name: en("settings.statuses.name", { name: "Replaying" }) })).toBeVisible();
    await expectNoSpanish(page, "Ajustes › Estados y motivos");
  });
});

const FOURTEEN_HOURS = "14";

/** GTA V con 14 h cargadas a mano, en «Jugando». */
async function addGta(page: Page): Promise<string> {
  const dialog = await openIgdbForm(page, "grand", "Grand Theft Auto V");
  await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: "Jugando" });
  await dialog.getByRole("spinbutton", { name: "Horas jugadas" }).fill(FOURTEEN_HOURS);
  return saveIgdbForm(page, dialog, "Grand Theft Auto V");
}

/** Pasa el juego a «Abandonado»; deja abierta la ventana en «¿Por qué lo dejás?». */
async function abandon(page: Page, gamePath: string): Promise<Locator> {
  const dialog = await openStatusDialog(page, gamePath);
  await dialog.getByRole("button", { name: "Abandonado", exact: true }).click();
  await dialog.getByRole("button", { name: "Guardar como «Abandonado»" }).click();
  const why = page.getByRole("dialog", { name: "¿Por qué lo dejás?" });
  await expect(why).toBeVisible();
  return why;
}

async function abandonWithReason(page: Page, gamePath: string, reason: string): Promise<void> {
  const why = await abandon(page, gamePath);
  await why.getByRole("button", { name: reason, exact: true }).click();
  await why.getByRole("button", { name: "Guardar" }).click();
  await expect(why).toBeHidden();
}

function journalEntries(page: Page): Locator {
  return page.getByRole("region", { name: /^Diario/ }).getByRole("listitem");
}

function abandonInfo(page: Page, title: string): Locator {
  return page.getByRole("button", { name: `Por qué dejaste ${title}` });
}

test.describe("abandonar un juego", () => {
  test("Abandonar con motivo", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);

    await abandonWithReason(page, gta, "Me aburrió");

    await expect(page.getByText("Abandonado", { exact: true }).first()).toBeVisible();
    await expect(journalEntries(page).first()).toContainText("Pasó a Abandonado · Me aburrió · con 14 h jugadas");
  });

  test("Saltear", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    const why = await abandon(page, gta);

    await why.getByRole("button", { name: "Saltear" }).click();

    await expect(why).toBeHidden();
    await page.reload();
    await expect(journalEntries(page).first()).toContainText("Pasó a Abandonado · con 14 h jugadas");
    await expect(journalEntries(page).first()).not.toContainText("Me aburrió");
  });

  test("Otros estados", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);

    await changeStatus(page, gta, "En pausa");

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(journalEntries(page).first()).toContainText("Pasó a En pausa");
  });

  test("Quitar un motivo usado", async ({ page }) => {
    await signInAsNewAccount(page);
    const eldenRing = await addManualGame(page, "Elden Ring");
    await abandonWithReason(page, eldenRing, "Muy difícil");
    await openStatuses(page);

    await page.getByRole("button", { name: "Quitar motivo Muy difícil" }).click();

    await expect(toast(page, "Quitaste «Muy difícil»")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Motivo Muy difícil" })).toHaveCount(0);
    await page.goto(eldenRing);
    await expect(journalEntries(page).first()).toContainText("Pasó a Abandonado · Muy difícil");
    await changeStatus(page, eldenRing, "Jugando");
    const why = await abandon(page, eldenRing);
    await expect(why.getByRole("button", { name: "Muy difícil", exact: true })).toHaveCount(0);
  });

  test("Tarjeta con motivo: el «i» no cambia el alto de la tarjeta", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await addWithStatus(page, "hades", "Hades", "Jugando");
    await abandonWithReason(page, gta, "Me aburrió");

    await page.goto("/library");

    await expect(abandonInfo(page, "Grand Theft Auto V")).toBeVisible();
    await expect(abandonInfo(page, "Hades")).toHaveCount(0);
    const [withInfo, without] = await Promise.all([
      gameCard(page, "Grand Theft Auto V").boundingBox(),
      gameCard(page, "Hades").boundingBox(),
    ]);
    expect(withInfo?.height).toBe(without?.height);
  });

  test("Tarjeta con motivo: se ve al pasar el mouse", { tag: "@desktop" }, async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await abandonWithReason(page, gta, "Me aburrió");
    await page.goto("/library");

    await abandonInfo(page, "Grand Theft Auto V").hover();

    await expect(page.getByText("Me aburrió · con 14 h jugadas")).toBeVisible();
  });

  test("Tarjeta con motivo: se ve al tocar", { tag: "@mobile" }, async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await abandonWithReason(page, gta, "Me aburrió");
    await page.goto("/library");

    await abandonInfo(page, "Grand Theft Auto V").click();

    await expect(page.getByText("Me aburrió · con 14 h jugadas")).toBeVisible();
    await expect(page).toHaveURL(/\/library$/);
  });

  test("el «i» no tapa las etiquetas de copias", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    for (const store of ["Steam", "GOG", "Epic Games"]) {
      await addCopy(page, gta, store, "Comprado");
    }
    await abandonWithReason(page, gta, "Me aburrió");
    await page.goto("/library");

    const card = gameCard(page, "Grand Theft Auto V");
    const mark = await abandonInfo(page, "Grand Theft Auto V").locator("span").boundingBox();
    const button = await abandonInfo(page, "Grand Theft Auto V").boundingBox();
    // Las etiquetas de copia: la clase termina en «_chip» (la fila que las contiene, en «_chips»).
    const chips = await card.locator("span").evaluateAll((elements) =>
      elements
        .filter((element) => [...element.classList].some((name) => name.endsWith("_chip")))
        .map((element) => element.getBoundingClientRect().toJSON() as DOMRect),
    );

    expect(chips).toHaveLength(3);
    expect(mark && button).toBeTruthy();
    expect(button?.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    expect(button?.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    expect(mark?.height).toBeLessThanOrEqual(chips[0].height);
    const overlapping = chips.filter(
      (chip) =>
        mark !== null &&
        mark.x < chip.right &&
        mark.x + mark.width > chip.left &&
        mark.y < chip.bottom &&
        mark.y + mark.height > chip.top,
    );
    expect(overlapping).toEqual([]);
  });
});
