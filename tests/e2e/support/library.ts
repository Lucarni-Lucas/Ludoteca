import { expect, type Locator, type Page, request as playwrightRequest } from "@playwright/test";

import { DB_CONTROL_URL, SEED_LIBRARY_PATH } from "./constants.ts";
import { translator } from "./i18n.ts";

const es = translator("es");

export function searchBox(page: Page): Locator {
  return page.getByRole("searchbox", { name: "Buscar juego" });
}

export function resultRow(page: Page, title: string): Locator {
  return page.getByRole("listitem").filter({ has: page.getByText(title, { exact: true }) });
}

/** Abre el formulario de alta de un juego del servidor falso de IGDB y devuelve la ventana. */
export async function openIgdbForm(page: Page, query: string, title: string): Promise<Locator> {
  await page.goto("/add");
  await searchBox(page).fill(query);
  await resultRow(page, title).getByRole("button", { name: "Agregar" }).click();

  const dialog = page.getByRole("dialog", { name: `Agregar «${title}»` });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Guarda el formulario de alta abierto y devuelve la ruta de la ficha del juego. */
export async function saveIgdbForm(page: Page, dialog: Locator, title: string): Promise<string> {
  await dialog.getByRole("button", { name: "Guardar juego" }).click();

  const added = resultRow(page, title).getByRole("link", { name: "Agregado" });
  await expect(added).toBeVisible();
  return (await added.getAttribute("href")) ?? "";
}

/** Agrega un juego del servidor falso de IGDB sin tocar el formulario y devuelve la ruta de su ficha. */
export async function addFromIgdb(page: Page, query: string, title: string): Promise<string> {
  return saveIgdbForm(page, await openIgdbForm(page, query, title), title);
}

/** `acquiredOn` es opcional, como en el diálogo: `AAAA-MM-DD`. */
export async function addCopy(page: Page, gamePath: string, store: string, kind: string, acquiredOn?: string): Promise<void> {
  await page.goto(gamePath);
  await page.getByRole("button", { name: "Agregar otra copia" }).click();

  const dialog = page.getByRole("dialog", { name: "Agregar copia" });
  await dialog.getByRole("combobox", { name: "Tienda" }).selectOption({ label: store });
  await dialog.getByRole("button", { name: kind, exact: true }).click();

  if (acquiredOn) {
    await dialog.getByLabel("Cuándo lo conseguiste (opcional)").fill(acquiredOn);
  }

  await dialog.getByRole("button", { name: "Guardar copia" }).click();
  await expect(dialog).toBeHidden();
}

/** En el celu el formulario vive en su propia ruta; desde 1024 px está al lado de la búsqueda. */
export async function openManualForm(page: Page): Promise<void> {
  const isNarrow = (page.viewportSize()?.width ?? 0) < 1024;
  await page.goto(isNarrow ? "/add/manual" : "/add");
}

export function gameCard(page: Page, title: string): Locator {
  return page.getByRole("article").filter({ has: page.getByText(title, { exact: true }) });
}

/** El renglón de las copias de una tarjeta: «Steam», «2 copias». */
export function cardCopies(page: Page, title: string, summary: string): Locator {
  return page.getByRole("button", { name: es("library.card.copiesInfo", { summary, title }) });
}

/** La ventanita abierta: una sola por vez. */
export function openNote(page: Page): Locator {
  return page.locator("[popover]:popover-open");
}

/** Carga un juego a mano, abre su ficha desde la biblioteca y devuelve su ruta. */
export async function addManualGame(page: Page, title: string): Promise<string> {
  await openManualForm(page);
  await page.getByRole("textbox", { name: "Título" }).fill(title);
  await page.getByRole("button", { name: "Guardar juego" }).click();
  await page.waitForURL("**/library");
  await page.getByRole("link", { name: `Ver la ficha de ${title}` }).click();
  await page.waitForURL("**/games/**");
  return new URL(page.url()).pathname;
}

/** Carga `count` juegos a mano en Backlog para la cuenta, que ya tiene que haber entrado, y recarga Mis juegos. */
export async function seedLibrary(page: Page, account: Readonly<{ email: string }>, count: number): Promise<void> {
  const context = await playwrightRequest.newContext();
  const query = `email=${encodeURIComponent(account.email)}&count=${count}`;
  const response = await context.post(`${DB_CONTROL_URL}${SEED_LIBRARY_PATH}?${query}`);
  expect(response.ok()).toBe(true);
  await context.dispose();
  await page.goto("/library");
}
