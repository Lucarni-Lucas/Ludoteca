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

/** Agrega un juego del IGDB falso con el estado elegido y devuelve la ruta de su ficha. */
export async function addWithStatus(page: Page, query: string, title: string, status: string): Promise<string> {
  const dialog = await openIgdbForm(page, query, title);
  await dialog.getByRole("combobox", { name: "Estado" }).selectOption({ label: status });
  return saveIgdbForm(page, dialog, title);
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

type FilterName = "store" | "kind" | "duration" | "played" | "score" | "tags" | "more";

/** Un filtro de Mis juegos, ya abierto y dibujado: su menú en la PC, o la hoja con todos en el celu. */
export async function openFilter(page: Page, filter: FilterName): Promise<Locator> {
  if ((page.viewportSize()?.width ?? 0) < 1024) {
    const sheet = page.getByRole("dialog", { name: es("filters.title") });

    if (!(await sheet.isVisible())) {
      await page.getByRole("button", { name: es("filters.title") }).click();
    }

    await expect(sheet).toBeVisible();
    return sheet;
  }

  const name = es(`filters.names.${filter}`);
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  const menu = page.getByRole("dialog", { name });
  // El contenido se dibuja después de abrirse: quien mide enseguida, sin esperar, no encontraría nada.
  await expect(menu).toBeVisible();
  return menu;
}

/** Una opción de un filtro: una fila en el menú de la PC, un chip en la hoja del celu. */
export function filterOption(filter: Locator, name: string | RegExp): Locator {
  return filter.getByRole("checkbox", { name }).or(filter.getByRole("button", { name }));
}

/** Escape cierra las dos: el menú y la hoja. */
export async function closeFilter(page: Page, filter: Locator): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(filter).toBeHidden();
}

/** Cuántas tarjetas de Mis juegos entran en la primera fila. */
export async function gridColumns(page: Page): Promise<number> {
  const tops = await page.getByRole("article").evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top));
  return tops.filter((top) => top === tops[0]).length;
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

/**
 * Carga `count` juegos a mano en Backlog para la cuenta, que ya tiene que haber entrado, y recarga Mis juegos. Con
 * `droppedStatuses` o `finishedStatuses`, los reparte en esa cantidad de estados propios de Dejado y de Terminado.
 */
export async function seedLibrary(
  page: Page,
  account: Readonly<{ email: string }>,
  count: number,
  { droppedStatuses = 0, finishedStatuses = 0 }: Readonly<{ droppedStatuses?: number; finishedStatuses?: number }> = {},
): Promise<void> {
  const context = await playwrightRequest.newContext();
  const query = new URLSearchParams({
    email: account.email,
    count: String(count),
    droppedStatuses: String(droppedStatuses),
    finishedStatuses: String(finishedStatuses),
  }).toString();
  const response = await context.post(`${DB_CONTROL_URL}${SEED_LIBRARY_PATH}?${query}`);
  expect(response.ok()).toBe(true);
  await context.dispose();
  await page.goto("/library");
}
