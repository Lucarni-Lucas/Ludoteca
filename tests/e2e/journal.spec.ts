import { expect, type Locator, type Page, test } from "@playwright/test";

import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb, addManualGame, gameCard, openIgdbForm, saveIgdbForm } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";
import { connectSteamWith, newSteamId } from "./support/steam.ts";

const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const MIN_TOUCH_TARGET_PX = 44;
const DISCO_SESSIONS = 9;
const SESSION_HOURS = "2";
// El día de la app es el de Buenos Aires, aunque la máquina de los tests esté en otra zona.
const APP_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
const es = translator("es");
const en = translator("en");

type Entry = Readonly<{ date?: string; hours?: string; minutes?: string; text?: string }>;

function daysAgo(days: number): string {
  return APP_DAY.format(new Date(Date.now() - days * 86_400_000));
}

/** «3 nov», como lo muestra la ficha en español. */
function dayMonth(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return es("dates.dayMonth", { day, month: es(`dates.months.${month}` as "dates.months.1") });
}

/** El aviso flotante: la ficha tiene otro `status`, el del puntaje para lectores de pantalla. */
function toast(page: Page, text: string): Locator {
  return page.getByRole("status").filter({ hasText: text });
}

function journal(page: Page): Locator {
  return page.getByRole("region", { name: /^Diario/ });
}

function entries(page: Page): Locator {
  return journal(page).getByRole("listitem");
}

async function openJournalDialog(page: Page): Promise<Locator> {
  await journal(page).getByRole("button", { name: "Anotar en el diario" }).click();
  const dialog = page.getByRole("dialog", { name: "Anotar en el diario" });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Anota desde la ficha abierta; espera a que la ventana se cierre. */
async function addEntry(page: Page, { date, hours, minutes, text }: Entry): Promise<void> {
  const dialog = await openJournalDialog(page);

  if (date) {
    await dialog.getByLabel("Fecha").fill(date);
  }

  if (hours) {
    await dialog.getByRole("spinbutton", { name: "Horas" }).fill(hours);
  }

  if (minutes) {
    await dialog.getByRole("spinbutton", { name: "Minutos" }).fill(minutes);
  }

  if (text) {
    await dialog.getByRole("textbox", { name: "Texto (opcional)" }).fill(text);
  }

  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();
}

async function changeStatus(page: Page, status: string): Promise<void> {
  await page.getByRole("button", { name: "Cambiar estado" }).click();
  const dialog = page.getByRole("dialog", { name: "Cambiar estado" });
  await dialog.getByRole("button", { name: status, exact: true }).click();
  await dialog.getByRole("button", { name: `Guardar como «${status}»` }).click();
  await expect(dialog).toBeHidden();
}

async function openGame(page: Page, query: string, title: string): Promise<string> {
  const gamePath = await addFromIgdb(page, query, title);
  await page.goto(gamePath);
  return gamePath;
}

test.describe("diario", () => {
  test("Diario de Disco Elysium", async ({ page }) => {
    // Anota nueve sesiones de a una, como el usuario: lleva más que el tiempo de un test común.
    test.slow();
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    await changeStatus(page, "Jugando");

    for (let index = DISCO_SESSIONS; index >= 1; index -= 1) {
      await addEntry(page, { date: daysAgo(index), hours: SESSION_HOURS, text: `Sesión ${DISCO_SESSIONS + 1 - index}` });
    }

    await expect(journal(page).getByRole("heading", { name: "Diario · 9 sesiones · 18 h" })).toBeVisible();
    await expect(entries(page)).toHaveCount(DISCO_SESSIONS + 1);
    await expect(entries(page).first()).toContainText("Pasó a Jugando");
    await expect(entries(page).nth(1)).toContainText("Sesión 9");
    await expect(entries(page).last()).toContainText("Sesión 1");
  });

  test("Sesión con nota", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    await addEntry(page, { date: daysAgo(3), hours: "3", minutes: "5", text: "Mucho más texto del que esperaba" });

    await addEntry(page, { hours: "2", minutes: "10", text: "Me cuesta dejar de leer cada diálogo" });

    await expect(toast(page, "Anotado en el diario")).toBeVisible();
    await expect(entries(page).first()).toContainText("2 h 10 min");
    await expect(entries(page).first()).toContainText("Me cuesta dejar de leer cada diálogo");
    await expect(journal(page).getByRole("heading", { name: "Diario · 2 sesiones · 5 h 15 min" })).toBeVisible();
  });

  test("Solo el tiempo", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");

    await addEntry(page, { minutes: "45" });

    await expect(journal(page).getByRole("heading", { name: "Diario · 1 sesión · 45 min" })).toBeVisible();
    await expect(entries(page).first()).toContainText("45 min");
  });

  test("Solo el texto", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");

    await addEntry(page, { text: "Arranqué con un detective que duda de todo" });

    await expect(entries(page).first()).toContainText(`${dayMonth(daysAgo(0))}Arranqué con un detective que duda de todo`, {
      ignoreCase: true,
    });
    await expect(journal(page).getByRole("heading", { level: 2 })).toHaveText("Diario");
  });

  test("Entrada vacía", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    const dialog = await openJournalDialog(page);

    await dialog.getByRole("button", { name: "Guardar" }).click();

    await expect(dialog.getByText("Anotá cuánto jugaste o escribí algo")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(entries(page)).toHaveCount(0);
  });

  test("Fecha vieja", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "hollow", "Hollow Knight");
    await addEntry(page, { date: "2023-08-14", hours: "1", text: "Sesión de 2023" });
    await addEntry(page, { date: "2025-02-01", hours: "1", text: "Sesión de 2025" });

    await addEntry(page, { date: "2024-03-03", text: "Nota de 2024" });

    await expect(entries(page).nth(0)).toContainText("Sesión de 2025");
    await expect(entries(page).nth(1)).toContainText("Nota de 2024");
    await expect(entries(page).nth(1)).toContainText("3 mar 2024", { ignoreCase: true });
    await expect(entries(page).nth(2)).toContainText("Sesión de 2023");
  });

  test("Dos entradas del mismo día", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    await addEntry(page, { hours: "1", text: "La sesión" });

    await addEntry(page, { text: "La nota" });

    await expect(entries(page).nth(0)).toContainText("La nota");
    await expect(entries(page).nth(1)).toContainText("La sesión");
  });

  test("Borrar una entrada", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    await addEntry(page, { text: "Para borrar" });

    await journal(page).getByRole("button", { name: /^Borrar la entrada del/ }).click();
    const confirm = page.getByRole("dialog", { name: "Borrar la entrada" });
    await confirm.getByRole("button", { name: "Borrar" }).click();

    await expect(confirm).toBeHidden();
    await expect(toast(page, "Entrada borrada")).toBeVisible();
    await expect(journal(page).getByText("Para borrar")).toHaveCount(0);
  });

  test("Agregar con nota", async ({ page }) => {
    await signInAsNewAccount(page);
    const dialog = await openIgdbForm(page, "outer", "Outer Wilds");
    await dialog.getByRole("textbox", { name: "Nota (opcional)" }).fill("Me lo recomendó Martín");
    const gamePath = await saveIgdbForm(page, dialog, "Outer Wilds");

    await page.goto(gamePath);

    await expect(entries(page)).toHaveCount(1);
    await expect(entries(page).first()).toContainText("Me lo recomendó Martín");
    await expect(entries(page).first()).toContainText(dayMonth(daysAgo(0)), { ignoreCase: true });
  });

  test("Cambio sin motivo", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "hades", "Hades");

    await changeStatus(page, "Jugando");

    await expect(entries(page).first()).toContainText("Pasó a Jugando");
    await expect(entries(page).first()).toContainText(dayMonth(daysAgo(0)), { ignoreCase: true });
    // Un cambio de estado se borra, pero no se edita.
    await expect(entries(page).first().getByRole("button")).toHaveText(["Borrar"]);
  });

  test("Borrar un cambio de estado", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "hades", "Hades");
    await changeStatus(page, "Quiero jugarlo");
    await changeStatus(page, "Backlog");
    const statusCard = page.locator("section").filter({ has: page.getByRole("button", { name: "Cambiar estado" }) });
    // La ficha se refresca después de cerrar la ventana: hasta ver «Backlog», la tarjeta puede seguir en el estado anterior.
    await expect(entries(page).first()).toContainText("Pasó a Backlog");
    await expect(statusCard).toContainText("Backlog");
    const before = await statusCard.innerText();
    await entries(page).filter({ hasText: "Pasó a Quiero jugarlo" }).getByRole("button", { name: /^Borrar el cambio de estado del/ }).click();
    const confirm = page.getByRole("dialog", { name: "Borrar el cambio de estado" });
    await expect(confirm).toContainText("El juego sigue en el estado que tiene ahora.");

    await confirm.getByRole("button", { name: "Borrar" }).click();

    await expect(confirm).toBeHidden();
    await expect(toast(page, "Cambio de estado borrado")).toBeVisible();
    await expect(entries(page).filter({ hasText: "Pasó a Quiero jugarlo" })).toHaveCount(0);
    await expect(entries(page).first()).toContainText("Pasó a Backlog");
    expect(await statusCard.innerText()).toBe(before);
  });

  test("los botones del diario cumplen la zona táctil", { tag: "@mobile" }, async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    await addEntry(page, { hours: "1", text: "Con botones" });
    // La ventana se cierra al guardar y la lista se actualiza después: se mide recién con la entrada y sus botones.
    await expect(entries(page).filter({ hasText: "Con botones" })).toBeVisible();

    const boxes = await journal(page).getByRole("button").evaluateAll((elements) =>
      elements.map((element) => {
        const { width, height } = element.getBoundingClientRect();
        return { label: element.textContent ?? "", width, height };
      }),
    );

    const tooSmall = boxes.filter(({ width, height }) => width < MIN_TOUCH_TARGET_PX || height < MIN_TOUCH_TARGET_PX);
    expect(boxes).toHaveLength(3);
    expect(tooSmall).toEqual([]);
  });

  test("no tiene desplazamiento horizontal a 360 px", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "disco", "Disco Elysium");
    await changeStatus(page, "Jugando");
    await addEntry(page, { hours: "2", minutes: "10", text: "Una nota larga para ver que el texto baje de renglón sin empujar la ficha" });
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });

    await page.reload();

    await expect(entries(page)).toHaveCount(2);
    await expectNoHorizontalScroll(page, "la ficha con el diario");
    await openJournalDialog(page);
    await expectNoHorizontalScroll(page, "el diálogo del diario");
  });
});

/** «Jugaste» en PC (bloque «Datos») o «X h jugadas» en el encabezado del celu: el que esté a la vista. */
async function expectPlayed(page: Page, hours: string): Promise<void> {
  const isNarrow = (page.viewportSize()?.width ?? 0) < 1024;
  const shown = isNarrow
    ? page.getByText(`${hours} h jugadas`).filter({ visible: true })
    : page.locator("dt", { hasText: "Jugaste" }).locator("xpath=following-sibling::dd[1]").filter({ visible: true });

  await expect(shown.first()).toContainText(`${hours} h`);
}

async function expectCardHours(page: Page, title: string, hours: string): Promise<void> {
  await page.goto("/library");
  await expect(gameCard(page, title).getByText(`${hours} h`, { exact: true })).toBeVisible();
}

test.describe("horas jugadas con el diario", () => {
  test("Suma de sesiones y Las notas no suman horas", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addManualGame(page, "Stardew Valley");
    await addCopy(page, gamePath, "Nintendo Switch", "Físico");
    await addEntry(page, { date: daysAgo(2), hours: "2", minutes: "10" });
    await addEntry(page, { date: daysAgo(1), hours: "3", minutes: "5" });

    await addEntry(page, { text: "Me casé con Abigail" });

    await expect(journal(page).getByRole("heading", { name: "Diario · 2 sesiones · 5 h 15 min" })).toBeVisible();
    await expectPlayed(page, "5.3");
    await expectCardHours(page, "Stardew Valley", "5.3");
  });

  test("Tienda en cero", async ({ page }) => {
    await signInAsNewAccount(page);
    await connectSteamWith(page, newSteamId());
    await page.goto("/library");
    await page.getByRole("link", { name: "Ver la ficha de 8BitMMO" }).click();
    await page.waitForURL("**/games/**");
    await expectPlayed(page, "0");

    await addEntry(page, { hours: "1", minutes: "30" });
    await addEntry(page, { hours: "1", minutes: "30" });

    await expectPlayed(page, "3");
    await expectCardHours(page, "8BitMMO", "3");
  });

  test("Total a mano", async ({ page }) => {
    await signInAsNewAccount(page);
    await openGame(page, "hades", "Hades");
    await addEntry(page, { hours: "5" });
    await expectPlayed(page, "5");

    await page.getByRole("button", { name: "Cargar horas" }).filter({ visible: true }).first().click();
    const dialog = page.getByRole("dialog", { name: "Horas jugadas" });
    await dialog.getByRole("textbox", { name: "Horas jugadas" }).fill("70");
    await dialog.getByRole("button", { name: "Guardar" }).click();
    await expect(dialog).toBeHidden();

    await expectPlayed(page, "70");
    await expectCardHours(page, "Hades", "70");
  });
});

test.describe("diario en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("anota y muestra el diario en inglés", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "disco", "Disco Elysium");
    await switchToEnglish(page);
    await page.goto(gamePath);
    const playing = en("status.defaults.playing");
    await page.getByRole("button", { name: en("status.change") }).click();
    const statusDialog = page.getByRole("dialog", { name: en("status.change") });
    await statusDialog.getByRole("button", { name: playing, exact: true }).click();
    await statusDialog.getByRole("button", { name: en("status.dialog.saveAs", { status: playing }) }).click();
    await expect(statusDialog).toBeHidden();

    await page.getByRole("button", { name: en("journal.add") }).click();
    const dialog = page.getByRole("dialog", { name: en("journal.dialog.title") });
    await dialog.getByRole("spinbutton", { name: en("journal.dialog.hours") }).fill("2");
    await dialog.getByRole("spinbutton", { name: en("journal.dialog.minutes") }).fill("10");
    await dialog.getByRole("textbox", { name: en("journal.dialog.note") }).fill("Could not stop reading");
    await expectNoSpanish(page, "el diálogo del diario");
    await dialog.getByRole("button", { name: en("common.save") }).click();

    const region = page.getByRole("region", { name: new RegExp(`^${en("journal.title")}`) });
    await expect(region.getByRole("heading", { name: "Journal · 1 session · 2 h 10 min" })).toBeVisible();
    await expect(region).toContainText("Moved to Playing");
    await expectNoSpanish(page, "la ficha con el diario");
  });
});

test.describe("diario de un abandono", () => {
  test("Abandonado con motivo", async ({ page }) => {
    await signInAsNewAccount(page);
    const dialog = await openIgdbForm(page, "grand", "Grand Theft Auto V");
    await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: "Jugando" });
    await dialog.getByRole("spinbutton", { name: "Horas jugadas" }).fill("14");
    const gamePath = await saveIgdbForm(page, dialog, "Grand Theft Auto V");
    await page.goto(gamePath);
    await changeStatus(page, "Abandonado");
    const why = page.getByRole("dialog", { name: "¿Por qué lo dejás?" });

    await why.getByRole("button", { name: "Me aburrió", exact: true }).click();
    await why.getByRole("button", { name: "Guardar" }).click();

    await expect(why).toBeHidden();
    await expect(entries(page).first()).toContainText("Pasó a Abandonado · Me aburrió · con 14 h jugadas");
    await expect(entries(page).first()).toContainText(dayMonth(daysAgo(0)), { ignoreCase: true });
  });

  test("Borrar un abandono con motivo", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "grand", "Grand Theft Auto V");
    await page.goto(gamePath);
    await changeStatus(page, "Abandonado");
    const why = page.getByRole("dialog", { name: "¿Por qué lo dejás?" });
    await why.getByRole("button", { name: "Me aburrió", exact: true }).click();
    await why.getByRole("button", { name: "Guardar" }).click();
    await expect(why).toBeHidden();
    await page.goto("/library");
    await expect(page.getByRole("button", { name: "Por qué dejaste Grand Theft Auto V" })).toBeVisible();
    await page.goto(gamePath);
    await entries(page).first().getByRole("button", { name: /^Borrar el cambio de estado del/ }).click();
    const confirm = page.getByRole("dialog", { name: "Borrar el cambio de estado" });
    await expect(confirm).toContainText("con sus motivos");

    await confirm.getByRole("button", { name: "Borrar" }).click();

    await expect(confirm).toBeHidden();
    await expect(entries(page).filter({ hasText: "Pasó a Abandonado" })).toHaveCount(0);
    await expect(page.getByText("Abandonado", { exact: true }).first()).toBeVisible();
    await page.goto("/library");
    await expect(page.getByRole("button", { name: "Por qué dejaste Grand Theft Auto V" })).toHaveCount(0);
  });
});
