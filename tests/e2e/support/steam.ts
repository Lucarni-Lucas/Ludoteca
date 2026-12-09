import { expect, type Page, request as playwrightRequest } from "@playwright/test";

import { STEAM_ACCOUNT_PATH, STEAM_URL } from "./constants.ts";

export type OwnedGame = Readonly<{ appid: number; name: string; playtime_forever?: number }>;

const EIGHT_BIT_MMO: OwnedGame = { appid: 250420, name: "8BitMMO", playtime_forever: 0 };
const MATCHING_TIMEOUT_MS = 30_000;
const STEAM_ID_PREFIX = "7656119";
const STEAM_ID_DIGITS = 10;

let steamCounter = 0;

/** Una cuenta de Steam propia para cada test: el servidor falso guarda sus juegos aparte. */
export function newSteamId(): string {
  steamCounter += 1;
  const digits = String(Date.now()) + String(steamCounter);
  return STEAM_ID_PREFIX + digits.slice(-STEAM_ID_DIGITS);
}

export async function setSteamGames(steamId: string, games: readonly OwnedGame[]): Promise<void> {
  const context = await playwrightRequest.newContext();
  const response = await context.post(`${STEAM_URL}${STEAM_ACCOUNT_PATH}?steamid=${steamId}`, { data: { games } });
  expect(response.ok()).toBe(true);
  await context.dispose();
}

/** Conecta la cuenta e importa 8BitMMO, como la carga inicial: desde ahí la sincronización suma lo nuevo. */
export async function connectSteamWith(page: Page, steamId: string): Promise<void> {
  await setSteamGames(steamId, [EIGHT_BIT_MMO]);
  await page.goto("/import");
  await page.getByLabel("Link de tu perfil o SteamID").fill(steamId);
  await page.getByRole("button", { name: "Conectar" }).click();
  await expect(page.getByRole("progressbar")).toHaveCount(0, { timeout: MATCHING_TIMEOUT_MS });
  const row = page.getByRole("listitem").filter({ has: page.getByText("8BitMMO", { exact: true }) });
  await row.getByRole("button", { name: "Sí, algún día", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar importación" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Entraron" })).toBeVisible();
}
