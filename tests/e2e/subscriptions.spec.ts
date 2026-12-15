import { expect, type Page, test } from "@playwright/test";

import { expectNoHorizontalScroll, switchToEnglish, translator } from "./support/i18n.ts";
import { addCopy, addFromIgdb } from "./support/library.ts";
import { signInAsNewAccount } from "./support/session.ts";
import { addPrepaid, addRenewing, argentinaDay, toast } from "./support/subscriptions.ts";

const NARROW_WIDTH = 360;
const NARROW_HEIGHT = 800;
const en = translator("en");

function renewingRow(page: Page, name: string) {
  return page.getByRole("region", { name: "Se renuevan solas" }).getByRole("article", { name });
}

test.describe("Suscripciones", () => {
  test("carga las dos clases y suma por mes en cada moneda, con el precio cargado en la lista", async ({ page }) => {
    await signInAsNewAccount(page);
    await page.goto("/subscriptions");

    await addRenewing(page, { name: "Game Pass", price: "1000", currency: "ARS", nextChargeOn: argentinaDay(10) });
    await addRenewing(page, { name: "Nintendo Switch Online", price: "12000", currency: "ARS", period: "Anual", nextChargeOn: argentinaDay(200) });
    await addRenewing(page, { name: "Humble Choice", currency: "USD", nextChargeOn: argentinaDay(20) });
    await addPrepaid(page, { name: "Trackmania · Club", description: "1 año pagado una vez", expiresOn: argentinaDay(70) });

    await expect(page.getByRole("region", { name: "Por mes en ARS" })).toContainText("ARS 2000");
    await expect(page.getByRole("region", { name: "Por mes en USD" })).toContainText("Cargá el precio en la lista");
    await expect(page.getByRole("region", { name: "No se renuevan" }).getByRole("article", { name: "Trackmania · Club" })).toContainText("faltan 70 días");
    const price = renewingRow(page, "Humble Choice").getByRole("textbox", { name: "Precio de Humble Choice en USD" });
    await price.fill("12");
    await price.blur();
    await expect(toast(page, "Precio guardado")).toBeVisible();
    await expect(page.getByRole("region", { name: "Por mes en USD" })).toContainText("USD 12");
  });

  test("vincula juegos, respeta «Salió del catálogo», termina y reactiva", async ({ page }) => {
    await signInAsNewAccount(page);
    await page.goto("/subscriptions");
    await addRenewing(page, { name: "Game Pass", price: "1000", currency: "ARS", nextChargeOn: argentinaDay(10) });
    const hades = await addFromIgdb(page, "hades", "Hades");
    const frostpunk = await addFromIgdb(page, "frostpunk", "Frostpunk");

    // Desde la ficha: Hades se vincula al agregar su copia.
    await page.goto(hades);
    await page.getByRole("button", { name: "Agregar otra copia" }).click();
    const copyDialog = page.getByRole("dialog", { name: "Agregar copia" });
    await copyDialog.getByRole("combobox", { name: "Tienda" }).selectOption({ label: "Game Pass" });
    await copyDialog.getByRole("button", { name: "Suscripción", exact: true }).click();
    await copyDialog.getByRole("combobox", { name: "¿De qué suscripción?" }).selectOption({ label: "Game Pass" });
    await copyDialog.getByRole("button", { name: "Guardar copia" }).click();
    await expect(page.getByText("Suscripción: Game Pass")).toBeVisible();

    // Desde la suscripción: «Vincular juegos» con Frostpunk.
    await addCopy(page, frostpunk, "Game Pass", "Suscripción");
    await page.goto("/subscriptions");
    await renewingRow(page, "Game Pass").getByRole("button", { name: "Vincular juegos" }).click();
    const linkDialog = page.getByRole("dialog", { name: "Vincular juegos a Game Pass" });
    await linkDialog.getByRole("checkbox", { name: "Frostpunk · Game Pass" }).check();
    await linkDialog.getByRole("button", { name: "Vincular" }).click();
    await expect(toast(page, "Vinculamos 1 juego a Game Pass")).toBeVisible();
    await expect(renewingRow(page, "Game Pass")).toContainText("2 juegos: Frostpunk, Hades");
    await expect(renewingRow(page, "Game Pass")).toContainText("No tenés copias de tipo Suscripción sin vincular");

    // Hades sale del catálogo: queda marcada y vinculada.
    await page.goto(hades);
    await page.getByRole("button", { name: "Ya no lo tengo", exact: true }).click();
    const lostDialog = page.getByRole("dialog", { name: "Ya no lo tengo" });
    await lostDialog.getByRole("combobox", { name: "Motivo" }).selectOption({ label: "Salió del catálogo" });
    await lostDialog.getByRole("button", { name: /Guardar/ }).click();
    await expect(page.getByText("Salió del catálogo")).toBeVisible();
    await expect(page.getByText("Suscripción: Game Pass")).toBeVisible();

    // Terminar Game Pass: solo Frostpunk pasa a «Ya no lo tengo».
    await page.goto("/subscriptions");
    await renewingRow(page, "Game Pass").getByRole("button", { name: "Editar" }).click();
    await page.getByRole("button", { name: "Terminar suscripción" }).click();
    await page.getByRole("dialog", { name: "¿Terminar Game Pass?" }).getByRole("button", { name: "Sí, terminarla" }).click();
    const ended = page.getByRole("region", { name: "Terminadas" });
    await expect(ended).toContainText("1 juego que ya no tenés");
    await page.goto(frostpunk);
    await expect(page.getByText("Terminó la suscripción")).toBeVisible();

    // Reactivar: Frostpunk vuelve; Hades, que salió del catálogo, no.
    await page.goto("/subscriptions");
    await page.getByRole("button", { name: "Reactivar: Game Pass" }).click();
    await expect(toast(page, "Reactivaste Game Pass")).toBeVisible();
    await page.goto(frostpunk);
    await expect(page.getByText("Terminó la suscripción")).toBeHidden();
    await page.goto(hades);
    await expect(page.getByText("Salió del catálogo")).toBeVisible();
  });

  test("sin desplazamiento horizontal a 360 px", async ({ page }) => {
    await page.setViewportSize({ width: NARROW_WIDTH, height: NARROW_HEIGHT });
    await signInAsNewAccount(page);
    await page.goto("/subscriptions");
    await addRenewing(page, { name: "Nintendo Switch Online", price: "12000", currency: "ARS", period: "Anual", nextChargeOn: argentinaDay(200) });
    await addPrepaid(page, { name: "Ubisoft+ · 1 mes de regalo", expiresOn: argentinaDay(5) });

    await expect(page.getByRole("article", { name: "Ubisoft+ · 1 mes de regalo" })).toContainText("Vence pronto");
    await expectNoHorizontalScroll(page, "Suscripciones");
  });

});

test.describe("Suscripciones en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español y pasa a inglés en Ajustes, como el usuario.
  test.use({ locale: "es-AR" });

  test("carga una suscripción que se renueva y la suma en los totales", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);
    await page.goto("/subscriptions");

    await page.getByRole("button", { name: en("subscriptions.add") }).click();
    const dialog = page.getByRole("dialog", { name: en("subscriptions.dialog.addTitle") });
    await dialog.getByRole("button", { name: en("subscriptions.dialog.renewsYes") }).click();
    await dialog.getByLabel(en("subscriptions.dialog.name")).fill("Game Pass");
    await dialog.getByLabel(en("subscriptions.dialog.price")).fill("1000.50");
    await dialog.getByRole("button", { name: en("currency.choose") }).click();
    await dialog.getByRole("searchbox", { name: en("currency.search") }).fill("ARS");
    await dialog.getByRole("button", { name: /^ARS ·/ }).click();
    await dialog.getByLabel(en("subscriptions.dialog.nextCharge")).fill(argentinaDay(10));
    await dialog.getByRole("button", { name: en("common.save") }).click();

    await expect(page.getByRole("region", { name: en("subscriptions.totals.label", { currency: "ARS" }) })).toContainText("ARS 1000.50");
    await expect(page.getByRole("region", { name: en("subscriptions.renewing.title") })).toContainText(en("subscriptions.renewing.period.1"));
  });
});
