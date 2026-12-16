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

async function renameStatus(page: Page, current: string, name: string): Promise<void> {
  const input = page.getByRole("textbox", { name: `Nombre de ${current}` });
  await input.fill(name);
  await input.press("Enter");
  await expect(toast(page, "Estado renombrado")).toBeVisible();
}

/** Hades y Celeste en «Rejugando», con Ajustes abierto. */
async function replayingWithTwoGames(page: Page): Promise<readonly string[]> {
  const games = [await addWithStatus(page, "hades", "Hades", "Backlog"), await addWithStatus(page, "celeste", "Celeste", "Backlog")];
  await openStatuses(page);
  await createStatus(page, "En curso", "Rejugando");
  for (const gamePath of games) {
    await changeStatus(page, gamePath, "Rejugando");
  }
  await openStatuses(page);
  return games;
}

async function openRemoveReplaying(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Borrar Rejugando" }).click();
  const dialog = page.getByRole("dialog", { name: "Borrar «Rejugando»" });
  await expect(dialog).toBeVisible();
  return dialog;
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
    // El aviso sale antes de que se actualice la lista: se leen los nombres recién cuando están los tres.
    await expect(group(page, "En curso").getByRole("textbox")).toHaveCount(3);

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
    await replayingWithTwoGames(page);

    const dialog = await openRemoveReplaying(page);

    await expect(dialog.getByText("«Rejugando» tiene 2 juegos. Para borrarlo, primero elegí a qué estado los pasás.")).toBeVisible();
    const select = dialog.getByRole("combobox", { name: "Pasarlos a" });
    await expect(select).toHaveValue("");
    await expect(select.locator("option", { hasText: "Rejugando" })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Pasar y borrar" })).toBeDisabled();
    await select.selectOption({ label: "Jugando" });
    await expect(dialog.getByRole("button", { name: "Pasar y borrar" })).toBeEnabled();
  });

  test("Pasar y borrar", async ({ page }) => {
    await signInAsNewAccount(page);
    const games = await replayingWithTwoGames(page);
    const dialog = await openRemoveReplaying(page);
    await dialog.getByRole("combobox", { name: "Pasarlos a" }).selectOption({ label: "Jugando" });

    await dialog.getByRole("button", { name: "Pasar y borrar" }).click();

    await expect(dialog).toBeHidden();
    await expect(toast(page, "Estado borrado. Sus juegos pasaron a «Jugando»")).toBeVisible({ timeout: CREATE_TIMEOUT_MS });
    await expect(page.getByRole("textbox", { name: "Nombre de Rejugando" })).toHaveCount(0);
    for (const gamePath of games) {
      await page.goto(gamePath);
      await expect(journalEntries(page).first()).toContainText("Pasó a Jugando");
      await expect(page.getByText("Jugando", { exact: true }).first()).toBeVisible();
    }
  });

  test("Pasar a «Abandonado»", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await openStatuses(page);
    await createStatus(page, "En curso", "Rejugando");
    await changeStatus(page, gta, "Rejugando");
    await openStatuses(page);
    const dialog = await openRemoveReplaying(page);
    await dialog.getByRole("combobox", { name: "Pasarlo a" }).selectOption({ label: "Abandonado" });

    await dialog.getByRole("button", { name: "Pasar y borrar" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("dialog", { name: "¿Por qué lo dejás?" })).toHaveCount(0);
    await page.goto(gta);
    await expect(journalEntries(page).first()).toContainText("Pasó a Abandonado · con 14 h jugadas");
  });

  test("Estado sin juegos", async ({ page }) => {
    await signInAsNewAccount(page);
    await openStatuses(page);
    await createStatus(page, "En curso", "Rejugando");
    const dialog = await openRemoveReplaying(page);
    await expect(dialog.getByRole("button", { name: "Pasar y borrar" })).toHaveCount(0);

    await dialog.getByRole("button", { name: "Borrar" }).click();

    await expect(toast(page, "Estado borrado")).toBeVisible({ timeout: CREATE_TIMEOUT_MS });
    await expect(page.getByRole("textbox", { name: "Nombre de Rejugando" })).toHaveCount(0);
  });

  test("Nombre nuevo en todos lados", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addWithStatus(page, "hades", "Hades", "Jugando");
    await openStatuses(page);

    await renameStatus(page, "Abandonado", "Lo dejé");

    await expect(page.getByText("Lo dejé pide motivo")).toBeVisible();
    await expect(page.getByText("Aparecen cuando pasás un juego a «Lo dejé».")).toBeVisible();
    for (const path of ["/settings/statuses", "/library", gamePath, "/import", "/add"]) {
      await page.goto(path);
      await expect(page.locator("body"), path).not.toContainText("Abandonado");
    }
    const dialog = await openStatusDialog(page, gamePath);
    await expect(dialog.getByRole("button", { name: "Lo dejé", exact: true })).toBeVisible();
    await expect(dialog).not.toContainText("Abandonado");
  });

  test("Restaurar «Abandonado»", async ({ page }) => {
    await signInAsNewAccount(page);
    await openStatuses(page);
    await renameStatus(page, "Abandonado", "Lo dejé");
    const restore = page.getByRole("button", { name: "Restaurar nombre de Lo dejé" });
    const box = await restore.boundingBox();

    await restore.click();

    await expect(toast(page, "Nombre restaurado")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nombre de Abandonado" })).toHaveValue("Abandonado");
    await expect(page.getByRole("button", { name: /^Restaurar nombre/ })).toHaveCount(0);
    expect(box?.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    expect(box?.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
  });

  test("Sin renombrar", async ({ page }) => {
    await signInAsNewAccount(page);

    await openStatuses(page);

    await expect(page.getByRole("textbox", { name: "Nombre de Jugando" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Restaurar nombre/ })).toHaveCount(0);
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

  test("Restaurar «Abandonado» en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);
    await page.goto("/settings/statuses");
    const abandoned = en("status.defaults.abandoned");
    const input = page.getByRole("textbox", { name: en("settings.statuses.name", { name: abandoned }) });
    await input.fill("Quit it");
    await input.press("Enter");
    await expect(toast(page, en("settings.statuses.renamed"))).toBeVisible();
    await expect(page.getByText(en("settings.statuses.hints.dropped", { abandoned: "Quit it" }))).toBeVisible();

    await page.getByRole("button", { name: en("settings.statuses.restore", { name: "Quit it" }) }).click();

    await expect(toast(page, en("settings.statuses.restored"))).toBeVisible();
    await expect(page.getByRole("textbox", { name: en("settings.statuses.name", { name: abandoned }) })).toHaveValue("Abandoned");
    await expect(page.getByText(en("settings.statuses.hints.dropped", { abandoned }))).toBeVisible();
    await expectNoSpanish(page, "Ajustes › Estados y motivos con un nombre restaurado");
  });
});

const FOURTEEN_HOURS = "14";
// La ventanita del «i» queda a 6 px del ícono; un poco de margen por el redondeo de las posiciones.
const MAX_POPOVER_GAP_PX = 8;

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
  await abandonWith(page, gamePath, [reason]);
}

/** Abandona con esos motivos y, si va, una nota. */
async function abandonWith(page: Page, gamePath: string, reasons: readonly string[], note?: string): Promise<void> {
  const why = await abandon(page, gamePath);
  for (const reason of reasons) {
    await why.getByRole("button", { name: reason, exact: true }).click();
  }
  if (note) {
    await why.getByRole("textbox", { name: "Nota" }).fill(note);
  }
  await why.getByRole("button", { name: "Guardar" }).click();
  await expect(why).toBeHidden();
}

const TWO_REASONS = ["Me aburrió", "Problemas técnicos"];
const GTA_NOTE = "Demasiado largo";

/** La ventanita del «i»: pegada al ícono (arriba o abajo), centrada sobre él y entera dentro de la pantalla. */
async function expectNextToIcon(page: Page, title: string): Promise<void> {
  const popover = page.locator("[popover]:popover-open");
  await expect(popover).toHaveText("Me aburrió · Problemas técnicos");
  await expect(popover).toBeVisible();
  const [mark, box] = await Promise.all([abandonInfo(page, title).locator("span").boundingBox(), popover.boundingBox()]);
  const screen = page.viewportSize();

  expect(mark && box && screen).toBeTruthy();
  if (!mark || !box || !screen) {
    return;
  }

  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(screen.width);
  expect(box.y + box.height).toBeLessThanOrEqual(screen.height);
  const gap = Math.min(Math.abs(box.y - (mark.y + mark.height)), Math.abs(mark.y - (box.y + box.height)));
  expect(gap).toBeLessThanOrEqual(MAX_POPOVER_GAP_PX);
  const center = mark.x + mark.width / 2;
  expect(center).toBeGreaterThanOrEqual(box.x);
  expect(center).toBeLessThanOrEqual(box.x + box.width);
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

  test("Tarjeta con motivo: se ve al pasar el mouse, pegada al ícono", { tag: "@desktop" }, async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await abandonWith(page, gta, TWO_REASONS, GTA_NOTE);
    await page.goto("/library");

    await abandonInfo(page, "Grand Theft Auto V").hover();

    await expectNextToIcon(page, "Grand Theft Auto V");
    await expect(page.getByText(GTA_NOTE)).toHaveCount(0);
  });

  test("Tarjeta con motivo: se ve al tocar, pegada al ícono", { tag: "@mobile" }, async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await abandonWith(page, gta, TWO_REASONS, GTA_NOTE);
    await page.goto("/library");

    await abandonInfo(page, "Grand Theft Auto V").click();

    await expectNextToIcon(page, "Grand Theft Auto V");
    await expect(page).toHaveURL(/\/library$/);
  });

  // En el celu la barra de abajo taparía el ícono pegado al borde; a 390 px lo cubre «se ve al tocar».
  test("Tarjeta con motivo: abajo de la pantalla, la ventanita se abre arriba del ícono", { tag: "@desktop" }, async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await abandonWith(page, gta, TWO_REASONS);
    await page.goto("/library");
    const info = abandonInfo(page, "Grand Theft Auto V");
    const mark = await info.locator("span").boundingBox();
    // El ícono, a pocos píxeles del borde de abajo: no hay lugar debajo.
    await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height: Math.ceil((mark?.y ?? 0) + (mark?.height ?? 0) + 4) });

    await info.click();

    await expectNextToIcon(page, "Grand Theft Auto V");
    const [icon, box] = await Promise.all([info.locator("span").boundingBox(), page.locator("[popover]:popover-open").boundingBox()]);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(icon?.y ?? 0);
  });

  test("Abandono sin motivos", async ({ page }) => {
    await signInAsNewAccount(page);
    const gta = await addGta(page);
    await abandonWith(page, gta, [], GTA_NOTE);

    await page.goto("/library");

    await expect(gameCard(page, "Grand Theft Auto V")).toBeVisible();
    await expect(abandonInfo(page, "Grand Theft Auto V")).toHaveCount(0);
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
