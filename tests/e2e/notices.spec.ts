import { expect, type Page, request as playwrightRequest, test } from "@playwright/test";

import { APP_URL, CRON_SECRET } from "./support/constants.ts";
import { switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb } from "./support/library.ts";
import { newDeviceId, pushesTo, setEpicFreeGame, stubPush } from "./support/push.ts";
import { signInAsNewAccount } from "./support/session.ts";
import { addRenewing, argentinaDay, toast } from "./support/subscriptions.ts";

const IPHONE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const NO_DEVICE = "Todavía no activaste los avisos en ningún dispositivo: no te va a llegar ninguno";
const en = translator("en");

function deviceSection(page: Page) {
  return page.getByRole("region", { name: "Este dispositivo" });
}

async function activateDevice(page: Page): Promise<void> {
  await page.goto("/settings/notices");
  await deviceSection(page).getByRole("button", { name: "Recibir avisos en este dispositivo" }).click();
  await expect(toast(page, "Listo: este dispositivo va a recibir los avisos")).toBeVisible();
}

/** Llama a un cron como Vercel, con el secreto de los e2e. */
async function runCron(path: "/api/cron/notices" | "/api/cron/epic-free"): Promise<void> {
  const context = await playwrightRequest.newContext();
  const response = await context.get(`${APP_URL}${path}`, { headers: { authorization: `Bearer ${CRON_SECRET}` } });
  expect(response.ok()).toBe(true);
  await context.dispose();
}

test.describe("Ajustes › Avisos", () => {
  test("activa los avisos en el dispositivo, manda una de prueba y los desactiva", async ({ page }) => {
    const deviceId = newDeviceId();
    await stubPush(page, deviceId);
    await signInAsNewAccount(page);
    await page.goto("/settings/notices");
    await expect(page.getByText(NO_DEVICE)).toBeVisible();

    await activateDevice(page);
    await expect(page.getByText(NO_DEVICE)).toBeHidden();
    await deviceSection(page).getByRole("button", { name: "Mandar una de prueba" }).click();
    await expect(toast(page, "Te mandamos una de prueba")).toBeVisible();
    expect(await pushesTo(deviceId)).toBe(1);

    await deviceSection(page).getByRole("button", { name: "Dejar de recibirlos acá" }).click();
    await expect(toast(page, "Este dispositivo ya no recibe los avisos")).toBeVisible();
    await expect(page.getByText(NO_DEVICE)).toBeVisible();
  });

  test("Permiso negado", async ({ page }) => {
    await stubPush(page, newDeviceId(), { answer: "denied" });
    await signInAsNewAccount(page);
    await page.goto("/settings/notices");

    await deviceSection(page).getByRole("button", { name: "Recibir avisos en este dispositivo" }).click();

    await expect(deviceSection(page)).toContainText("Bloqueaste las notificaciones de Ludoteca.");
    await expect(deviceSection(page)).toContainText("permitilas para este sitio desde la configuración del navegador");
  });

  test("iPhone sin instalar", async ({ browser }) => {
    // Un contexto nuevo no hereda lo del proyecto: la dirección, el idioma y el service worker bloqueado van a mano.
    const context = await browser.newContext({
      baseURL: APP_URL,
      locale: "es-AR",
      userAgent: IPHONE_USER_AGENT,
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    await stubPush(page, newDeviceId(), { withoutPushManager: true });
    await signInAsNewAccount(page);

    await page.goto("/settings/notices");

    await expect(deviceSection(page)).toContainText("En iPhone, las notificaciones solo funcionan con la app instalada.");
    await expect(deviceSection(page).getByRole("link", { name: "Instalar la app" })).toHaveAttribute("href", "/settings/account");
    await context.close();
  });

  test("los interruptores y «Ya tenés Hades en Steam…» al agregar otra copia", async ({ page }) => {
    await signInAsNewAccount(page);
    await page.goto("/settings/notices");
    const toggles = page.getByRole("region", { name: "Qué te avisamos" });
    await expect(toggles.getByRole("switch", { name: "Juegos que querés y están gratis" })).toBeChecked();
    await expect(toggles.getByRole("switch", { name: "Bajadas de precio" })).toBeDisabled();

    await toggles.getByRole("switch", { name: "Antes de agregar algo que ya tenés" }).click();
    await expect(toast(page, "Aviso prendido")).toBeVisible();
    const hades = await addFromIgdb(page, "hades", "Hades");
    await addCopy(page, hades, "Steam", "Comprado");
    await page.getByRole("button", { name: "Agregar otra copia" }).click();
    const copyDialog = page.getByRole("dialog", { name: "Agregar copia" });
    await copyDialog.getByRole("combobox", { name: "Tienda" }).selectOption({ label: "Epic Games" });
    await copyDialog.getByRole("button", { name: "Gratis", exact: true }).click();
    await copyDialog.getByRole("button", { name: "Guardar copia" }).click();

    const confirm = page.getByRole("dialog", { name: "Ya lo tenés" });
    await expect(confirm).toContainText("Ya tenés Hades en Steam (comprado). ¿Lo agregás igual?");
    await confirm.getByRole("button", { name: "Sí, agregarla" }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByText("Epic Games", { exact: true })).toBeVisible();
  });

  test("los crons avisan un cobro a 3 días y un gratis de Epic una sola vez", async ({ page }) => {
    const deviceId = newDeviceId();
    await stubPush(page, deviceId);
    await signInAsNewAccount(page);
    await activateDevice(page);
    await page.goto("/subscriptions");
    await addRenewing(page, { name: "Game Pass", price: "1000", currency: "ARS", nextChargeOn: argentinaDay(3) });

    await runCron("/api/cron/notices");
    await runCron("/api/cron/notices");
    expect(await pushesTo(deviceId)).toBe(1);

    await addFromIgdb(page, "frostpunk", "Frostpunk");
    await setEpicFreeGame("Frostpunk");
    await runCron("/api/cron/epic-free");
    await runCron("/api/cron/epic-free");
    expect(await pushesTo(deviceId)).toBe(2);
  });

});

test.describe("Ajustes › Avisos en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español y pasa a inglés en Ajustes, como el usuario.
  test.use({ locale: "es-AR" });

  test("muestra que no hay dispositivo y el interruptor de los gratis de Epic", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);

    await page.goto("/settings/notices");

    await expect(page.getByRole("heading", { name: en("noticeSettings.title") })).toBeVisible();
    await expect(page.getByText(en("noticeSettings.noDevice"))).toBeVisible();
    await expect(page.getByRole("switch", { name: en("noticeSettings.toggles.notifyEpicFree.title") })).toBeChecked();
  });
});
