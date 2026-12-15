import { expect, type Locator, type Page } from "@playwright/test";

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE_LENGTH = 10;
// Argentina está siempre en UTC-3: el «hoy» de la app.
const ARGENTINA_OFFSET_MS = -3 * 60 * 60 * 1000;

/** El día `AAAA-MM-DD` de Argentina dentro de `days` días, como lo cuenta la app. */
export function argentinaDay(days: number): string {
  return new Date(Date.now() + ARGENTINA_OFFSET_MS + days * DAY_MS).toISOString().slice(0, ISO_DATE_LENGTH);
}

type Renewing = Readonly<{ name: string; price?: string; currency: string; period?: string; nextChargeOn: string }>;
type Prepaid = Readonly<{ name: string; description?: string; expiresOn: string }>;

function addDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Agregar suscripción" });
}

async function chooseCurrency(dialog: Locator, code: string): Promise<void> {
  await dialog.getByRole("button", { name: "Elegí la moneda" }).click();
  await dialog.getByRole("searchbox", { name: "Buscar moneda" }).fill(code);
  await dialog.getByRole("button", { name: new RegExp(`^${code} ·`) }).click();
}

export async function addRenewing(page: Page, subscription: Renewing): Promise<void> {
  await page.getByRole("button", { name: "Agregar suscripción" }).click();
  const dialog = addDialog(page);
  await dialog.getByRole("button", { name: "Sí, todos los meses o cada tanto" }).click();
  await dialog.getByLabel("Nombre").fill(subscription.name);

  if (subscription.price) {
    await dialog.getByLabel("Precio (opcional)").fill(subscription.price);
  }

  await chooseCurrency(dialog, subscription.currency);

  if (subscription.period) {
    await dialog.getByLabel("Cada cuánto se cobra").selectOption({ label: subscription.period });
  }

  await dialog.getByLabel("Próximo cobro").fill(subscription.nextChargeOn);
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();
}

export async function addPrepaid(page: Page, subscription: Prepaid): Promise<void> {
  await page.getByRole("button", { name: "Agregar suscripción" }).click();
  const dialog = addDialog(page);
  await dialog.getByRole("button", { name: "No, la pagué una vez" }).click();
  await dialog.getByLabel("Nombre").fill(subscription.name);

  if (subscription.description) {
    await dialog.getByLabel("Descripción (opcional)").fill(subscription.description);
  }

  await dialog.getByLabel("Vence el").fill(subscription.expiresOn);
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();
}

export function toast(page: Page, text: string): Locator {
  return page.getByRole("status").filter({ hasText: text });
}
