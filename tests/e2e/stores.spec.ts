import { expect, type Locator, type Page, request as playwrightRequest, test } from "@playwright/test";

import { STEAM_ACCOUNT_PATH, STEAM_URL } from "./support/constants.ts";
import { expectNoHorizontalScroll, expectNoSpanish, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb, gameCard } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";

type OwnedGame = Readonly<{ appid: number; name: string; playtime_forever?: number; playtime_2weeks?: number }>;

const EIGHT_BIT_MMO: OwnedGame = { appid: 250420, name: "8BitMMO", playtime_forever: 0 };
const CELESTE: OwnedGame = { appid: 504230, name: "Celeste", playtime_forever: 0 };
const MATCHING_TIMEOUT_MS = 30_000;
const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const STEAM_ID_PREFIX = "7656119";
const STEAM_ID_DIGITS = 10;

const en = translator("en");
let steamCounter = 0;

/** Una cuenta de Steam propia para cada test: el servidor falso guarda sus juegos aparte. */
function newSteamId(): string {
  steamCounter += 1;
  const digits = String(Date.now()) + String(steamCounter);
  return STEAM_ID_PREFIX + digits.slice(-STEAM_ID_DIGITS);
}

async function setSteamAccount(steamId: string, body: Readonly<{ games?: readonly OwnedGame[]; unavailable?: boolean }>): Promise<void> {
  const context = await playwrightRequest.newContext();
  const response = await context.post(`${STEAM_URL}${STEAM_ACCOUNT_PATH}?steamid=${steamId}`, { data: body });
  expect(response.ok()).toBe(true);
  await context.dispose();
}

function steamTile(page: Page): Locator {
  return page.getByRole("region", { name: "Se sincronizan solas" }).getByRole("article", { name: "Steam" });
}

function toast(page: Page, text: string): Locator {
  return page.getByRole("status").filter({ hasText: text });
}

/** Conecta la cuenta e importa 8BitMMO, como la carga inicial: desde ahí la sincronización suma juegos nuevos. */
async function connectAndImport(page: Page, steamId: string): Promise<void> {
  await setSteamAccount(steamId, { games: [EIGHT_BIT_MMO] });
  await page.goto("/import");
  await page.getByLabel("Link de tu perfil o SteamID").fill(steamId);
  await page.getByRole("button", { name: "Conectar" }).click();
  await expect(page.getByRole("progressbar")).toHaveCount(0, { timeout: MATCHING_TIMEOUT_MS });
  const row = page.getByRole("listitem").filter({ has: page.getByText("8BitMMO", { exact: true }) });
  await row.getByRole("button", { name: "Sí, algún día", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar importación" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Entraron" })).toBeVisible();
}

async function syncNow(page: Page): Promise<void> {
  await steamTile(page).getByRole("button", { name: /Sincronizar/ }).click();
}

test.describe("Tiendas", () => {
  test("muestra Steam, una tienda a mano y las tiendas sin conectar", async ({ page }) => {
    await signInAsNewAccount(page);
    await connectAndImport(page, newSteamId());
    const gamePath = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, gamePath, "itch.io", "Comprado");

    await page.goto("/stores");

    await expect(steamTile(page)).toContainText("1 juego");
    await expect(page.getByRole("region", { name: "Importadas o a mano" }).getByRole("article", { name: "itch.io" })).toContainText("cargado a mano");
    const notConnected = page.getByRole("region", { name: "Sin conectar" });
    await expect(notConnected.getByRole("listitem")).toHaveText([
      "Epic Games",
      "GOG",
      "Microsoft Store",
      "Nintendo Switch",
      "PlayStation",
      "EA app",
      "Ubisoft Connect",
      "Battle.net",
      "Amazon Games",
    ]);
    await expect(notConnected.getByRole("link", { name: "Game Pass y las demás suscripciones se manejan en Suscripciones" })).toBeVisible();
  });

  test("Sincronizar a pedido", async ({ page }) => {
    await signInAsNewAccount(page);
    const steamId = newSteamId();
    await connectAndImport(page, steamId);
    await setSteamAccount(steamId, { games: [EIGHT_BIT_MMO, CELESTE] });
    await page.goto("/stores");

    await syncNow(page);

    await expect(toast(page, "Sumamos 1 juego nuevo de Steam: Celeste")).toBeVisible();
    await expect(steamTile(page)).toContainText("hace un momento");
    await expect(steamTile(page)).toContainText("Sumamos 1 juego nuevo de Steam: Celeste");
    await page.goto("/library");
    await expect(gameCard(page, "Celeste")).toBeVisible();
  });

  test("Reembolso", async ({ page }) => {
    await signInAsNewAccount(page);
    const steamId = newSteamId();
    await connectAndImport(page, steamId);
    await setSteamAccount(steamId, { games: [] });
    await page.goto("/stores");
    await syncNow(page);
    await expect(steamTile(page)).toContainText("8BitMMO ya no aparece en tu cuenta de Steam");

    await steamTile(page).getByRole("button", { name: "Marcar «Ya no lo tengo»" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();

    await expect(toast(page, "8BitMMO pasó a «Ya no lo tengo».")).toBeVisible();
    await expect(steamTile(page)).not.toContainText("ya no aparece");
  });

  test("Steam caído", async ({ page }) => {
    await signInAsNewAccount(page);
    const steamId = newSteamId();
    await connectAndImport(page, steamId);
    await setSteamAccount(steamId, { unavailable: true });
    await page.goto("/stores");

    await syncNow(page);

    await expect(toast(page, "No se pudo sincronizar, probamos de nuevo mañana")).toBeVisible();
    await expect(steamTile(page)).toContainText("No se pudo sincronizar, probamos de nuevo mañana");
  });

  test("Desconectar", async ({ page }) => {
    await signInAsNewAccount(page);
    await connectAndImport(page, newSteamId());
    await page.goto("/stores");
    await steamTile(page).getByRole("button", { name: "Desconectar" }).click();

    await page.getByRole("dialog").getByRole("button", { name: "Desconectar" }).click();

    await expect(toast(page, "Desconectamos tu cuenta de Steam. Tus juegos quedan en la biblioteca.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Se sincronizan solas" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Importadas o a mano" }).getByRole("article", { name: "Steam" })).toBeVisible();
    await page.goto("/import");
    await expect(page.getByLabel("Link de tu perfil o SteamID")).toBeVisible();
  });

  test("Juego prestado, Salida confirmada y Deshacer", async ({ page }) => {
    await signInAsNewAccount(page);
    const gamePath = await addFromIgdb(page, "portal", "Portal 2");
    await addCopy(page, gamePath, "Steam", "Familia");
    await page.goto("/stores");
    const family = page.getByRole("region", { name: "Familia de Steam" });
    await expect(family).toContainText("1 juego compartido que no es tuyo: Portal 2");
    await family.getByRole("button", { name: "Salí de la familia" }).click();
    await expect(page.getByRole("dialog")).toContainText("Steam no te deja unirte a otra familia durante un año");

    await page.getByRole("dialog").getByRole("button", { name: "Salí de la familia" }).click();

    await expect(family).toContainText("Listo: Portal 2 pasó a «Ya no lo tengo». Tu puntaje y tus horas quedan guardados.");
    await family.getByRole("button", { name: "Deshacer" }).click();
    await expect(family).toContainText("Estás en una familia");
  });

  test("sin desplazamiento horizontal a 360 px", async ({ page }) => {
    await signInAsNewAccount(page);
    await connectAndImport(page, newSteamId());
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });

    await page.goto("/stores");

    await expect(steamTile(page)).toBeVisible();
    await expectNoHorizontalScroll(page, "Tiendas");
  });

});

test.describe("Tiendas en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("Tiendas en inglés, con Steam conectada y la familia", async ({ page }) => {
    await signInAsNewAccount(page);
    await connectAndImport(page, newSteamId());
    const gamePath = await addFromIgdb(page, "portal", "Portal 2");
    await addCopy(page, gamePath, "Steam", "Familia");
    await switchToEnglish(page);

    await page.goto("/stores");

    await expect(page.getByRole("heading", { level: 1, name: en("stores.title") })).toBeVisible();
    const synced = page.getByRole("region", { name: en("stores.groups.synced") }).getByRole("article", { name: "Steam" });
    await expect(synced).toContainText(en("stores.via.account"));
    // 8BitMMO y Portal 2: la copia Familia también es un juego vigente en Steam.
    await expect(synced).toContainText(en("stores.games", { count: 2 }));
    await expect(page.getByRole("region", { name: en("stores.family.title") })).toContainText(en("stores.family.inFamily"));
    await expect(page.getByRole("region", { name: en("stores.groups.notConnected") })).toContainText(en("stores.subscriptionsNote"));
    await expectNoSpanish(page, "Tiendas");
    await expectNoHorizontalScroll(page, "Tiendas");
  });
});
