import { expect, type Locator, type Page, request as playwrightRequest, test } from "@playwright/test";

import { APP_NAME } from "../../src/shared/app-name.ts";
import { APP_URL, FAKE_COVER_PATH, IGDB_URL } from "./support/constants.ts";
import { resumeDatabase, stallDatabase } from "./support/database.ts";
import { expectNoHorizontalScroll, switchToEnglish, translator } from "./support/i18n.ts";
import { addFromIgdb, openManualForm } from "./support/library.ts";
import {
  advanceClock,
  goOffline,
  goOnline,
  readStored,
  saveOfflineCopy,
  storedSavedAt,
  waitForServiceWorker,
} from "./support/offline.ts";
import { signIn, signInAsNewAccount, signInButton } from "./support/session.ts";

// Los demás specs corren sin service worker (playwright.config.ts); este es el que lo prueba (`08` design.md §16).
test.use({ serviceWorkers: "allow" });

const es = translator("es");
const en = translator("en");

const THEME_BACKGROUND = "#0f1213";
/** `--warning`, el naranja de los avisos. */
const WARNING_ORANGE = "rgb(255, 181, 77)";
const HOURS_AGO = 2;
const MIN_TOUCH_TARGET_PX = 44;
const NARROW = { width: 360, height: 800 };
const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

const OFFLINE_BANNER = es("offline.banner.offlineWithAge", { age: es("offline.age.hours", { count: HOURS_AGO }) });
const SLOW_BANNER = es("offline.banner.slowWithAge", { age: es("offline.age.hours", { count: HOURS_AGO }) });
const DETAIL_MISSING = es("offline.detailMissing");

function checkBox(page: Page): Locator {
  return page.getByRole("searchbox", { name: "Nombre del juego" });
}

function checkResult(page: Page, title: string): Locator {
  return page.getByRole("article").filter({ has: page.getByRole("heading", { name: title }) });
}

/** Carga una imagen en la página, como `<img>`, y devuelve su ancho: 0 si no cargó. */
async function loadImage(page: Page, src: string): Promise<number> {
  return page.evaluate(
    (url) =>
      new Promise<number>((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image.naturalWidth);
        image.onerror = () => resolve(0);
        image.src = url;
      }),
    src,
  );
}

async function signOut(page: Page): Promise<void> {
  await page.goto("/settings/account");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(signInButton(page)).toBeVisible();
}

test.describe("App instalable", () => {
  test("el service worker controla la página y sin conexión no llega a la red", async ({ page }) => {
    await page.goto("/login");
    await waitForServiceWorker(page);

    await goOffline(page);
    const reached = await page.evaluate(() =>
      fetch("/manifest.webmanifest", { cache: "no-store" }).then(
        () => true,
        () => false,
      ),
    );

    expect(reached).toBe(false);
  });

  test("La primera visita", async ({ page }) => {
    await signInAsNewAccount(page);
    await page.goto("/library");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.addInitScript(() => {
      sessionStorage.setItem("started-outside", String(navigator.serviceWorker.controller === null));
    });
    const openedAt = Date.now();

    // Recargar sin caché saltea el service worker: la página queda afuera, como la que se abre mientras se activa.
    const devTools = await page.context().newCDPSession(page);
    await Promise.all([page.waitForEvent("load"), devTools.send("Page.reload", { ignoreCache: true })]);

    expect(await page.evaluate(() => sessionStorage.getItem("started-outside"))).toBe("true");
    await waitForServiceWorker(page);
    await expect.poll(async () => Date.parse((await storedSavedAt(page)) ?? "") >= openedAt).toBe(true);
  });

  test("Instalar en Android", async () => {
    const api = await playwrightRequest.newContext({ baseURL: APP_URL });

    const response = await api.get("/manifest.webmanifest");

    expect(response.ok()).toBe(true);
    const manifest = (await response.json()) as {
      name: string;
      short_name: string;
      display: string;
      start_url: string;
      background_color: string;
      theme_color: string;
      icons: { src: string; sizes: string; purpose: string }[];
    };
    expect(manifest).toMatchObject({
      name: APP_NAME,
      short_name: APP_NAME,
      display: "standalone",
      start_url: "/library",
      background_color: THEME_BACKGROUND,
      theme_color: THEME_BACKGROUND,
    });
    for (const icon of manifest.icons) {
      const image = await api.get(icon.src);
      expect(image.ok(), icon.src).toBe(true);
      expect(image.headers()["content-type"]).toBe("image/png");
    }
    await api.dispose();
  });

  test("Instalar en iPhone", async ({ page }) => {
    await page.goto("/login");

    const appleIcon = page.locator('link[rel="apple-touch-icon"]');
    await expect(appleIcon).toHaveAttribute("sizes", "180x180");
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", APP_NAME);
    await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
    const icon = await page.request.get((await appleIcon.getAttribute("href")) ?? "");
    expect(icon.ok()).toBe(true);
  });

  test("Instalar en la PC", async ({ page }) => {
    await page.goto("/login");
    await waitForServiceWorker(page);

    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute("href");
    const manifest = (await (await page.request.get(manifestHref ?? "")).json()) as {
      display: string;
      icons: { sizes: string; purpose: string }[];
    };

    expect(manifest.display).toBe("standalone");
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: "192x192", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
      ]),
    );
  });
});

test.describe("Sin conexión", () => {
  test("«¿Lo tengo?» sin señal", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "sid", "Sid Meier's Civilization VI");
    await saveOfflineCopy(page);
    await advanceClock(page, HOURS_AGO);
    await goOffline(page);

    await page.goto("/check");
    await checkBox(page).fill("civ");

    await expect(checkResult(page, "Sid Meier's Civilization VI")).toBeVisible();
    await expect(page.getByText(OFFLINE_BANNER)).toBeVisible();
  });

  test("Otro nombre sin señal", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "grand theft", "Grand Theft Auto V");
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto("/check");
    await checkBox(page).fill("GTA 5");

    await expect(checkResult(page, "Grand Theft Auto V")).toBeVisible();
  });

  test("Sin resultados sin señal", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto("/check");
    await checkBox(page).fill("Celeste");

    await expect(page.getByText(es("check.noMatch.offline"))).toBeVisible();
    await expect(page.getByText("No lo tenés")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Agregar a tu biblioteca" })).toHaveCount(0);
  });

  test("Ficha abierta antes", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addFromIgdb(page, "hades", "Hades");
    await page.goto(hades);
    await page.getByRole("button", { name: "Anotar en el diario" }).click();
    const dialog = page.getByRole("dialog", { name: "Anotar en el diario" });
    await dialog.getByRole("textbox", { name: "Texto (opcional)" }).fill("Llegué a Elysium");
    await dialog.getByRole("button", { name: "Guardar" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("textbox", { name: "Tu reseña" }).fill("Cada muerte suma algo.");
    await page.getByRole("button", { name: "Guardar reseña" }).click();
    const gameId = hades.split("/").pop() ?? "";
    await expect
      .poll(async () => ((await readStored(page, "game-details", gameId)) as { review?: string } | null)?.review)
      .toBe("Cada muerte suma algo.");
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto(hades);

    await expect(page.getByText("Llegué a Elysium")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Tu reseña" })).toHaveValue("Cada muerte suma algo.");
  });

  test("Ficha nunca abierta", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto(hades);

    await expect(page.getByRole("heading", { level: 1, name: "Hades" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Cambiar estado" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Puntaje" })).toBeVisible();
    await expect(page.getByText(DETAIL_MISSING)).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Tu reseña" })).toHaveCount(0);
  });

  test("Cambiar estado sin conexión", async ({ page }) => {
    await signInAsNewAccount(page);
    const hades = await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto(hades);

    await expect(page.getByRole("button", { name: "Cambiar estado" })).toBeDisabled();
    await expect(page.getByText(/Para guardar cambios necesitás conexión\./)).toBeVisible();
  });

  test("Vuelve la señal", async ({ page, browser }) => {
    // Arma la biblioteca en dos dispositivos: lleva más que el tiempo de un test común.
    test.slow();
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await goOffline(page);
    await page.goto("/library");
    await expect(page.getByText(/^Sin conexión/)).toBeVisible();
    // Otro dispositivo de la misma cuenta, con conexión, cambia la biblioteca mientras este está sin señal.
    const other = await browser.newContext({ storageState: await page.context().storageState(), serviceWorkers: "block" });
    const otherPage = await other.newPage();
    await openManualForm(otherPage);
    await otherPage.getByRole("textbox", { name: "Título" }).fill("Celeste");
    await otherPage.getByRole("button", { name: "Guardar juego" }).click();
    await otherPage.waitForURL("**/library");
    await other.close();

    await goOnline(page);

    // Si la prueba al volver la señal se adelanta a la red, la siguiente sale a los 10 s.
    await expect(page.getByRole("link", { name: "Ver la ficha de Celeste" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/^Sin conexión/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Seleccionar" })).toBeEnabled();
  });

  test("Cerrar sesión", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);

    await signOut(page);

    await goOffline(page);
    await page.goto("/library");
    await expect(page.getByText(es("offline.noData"))).toBeVisible();
    await expect(page.getByText("Hades")).toHaveCount(0);
  });

  test("Búsquedas recientes al cerrar sesión", async ({ page }) => {
    const account = await signInAsNewAccount(page);
    await page.goto("/check");
    await checkBox(page).fill("Hades");
    await checkBox(page).press("Enter");
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem("ludoteca.check.recent"))).toContain("Hades");

    await signOut(page);
    await signIn(page, account);

    await page.goto("/check");
    await expect(page.getByRole("button", { name: "Hades", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("ludoteca.check.recent"))).toBeNull();
  });

  test("Página lenta", async ({ page }) => {
    // Las conexiones que la base trabada dejó colgadas tardan en soltarse: puede haber más de una vuelta lenta.
    test.slow();
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await advanceClock(page, HOURS_AGO);
    // Con señal, el servidor tarda más que el tiempo máximo: `context.route` no llega a los pedidos del service worker.
    await stallDatabase(page);

    await page.goto("/library");

    await expect(page.getByText(SLOW_BANNER)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Sin conexión/)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Ver la ficha de Hades" })).toBeVisible();
    await resumeDatabase();
    await expect(page.getByText(SLOW_BANNER)).toHaveCount(0, { timeout: 60_000 });
    await expect(page.getByRole("link", { name: "Ver la ficha de Hades" })).toBeVisible();
  });

  test("Versión nueva", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await page.goto("/library");
    await waitForServiceWorker(page);

    const response = await page.goto("/library");

    // La página de verdad trae la biblioteca en el HTML; la de sin conexión la pinta recién en el navegador.
    expect(await response?.text()).toContain("Hades");
    const registration = await page.evaluate(async () => {
      const current = await navigator.serviceWorker.getRegistration();
      return { active: current?.active?.state ?? null, waiting: current?.waiting !== null };
    });
    expect(registration).toEqual({ active: "activated", waiting: false });
  });

  test("una portada vista se muestra sin conexión y una no vista queda vacía", async ({ page }) => {
    // La imagen se pide como la pide la tarjeta de un juego: el formulario solo acepta portadas https, y el
    // servidor falso es http.
    const seenCover = `${IGDB_URL}${FAKE_COVER_PATH}`;
    const unseenCover = `${IGDB_URL}/covers/nunca-vista.png`;
    await signInAsNewAccount(page);
    // Se ingresa mientras el service worker se instala: la página que queda al ingresar puede no quedar controlada.
    await page.goto("/library");
    await waitForServiceWorker(page);
    expect(await loadImage(page, seenCover)).toBeGreaterThan(0);
    await goOffline(page);

    await page.goto("/library");

    expect(await loadImage(page, seenCover)).toBeGreaterThan(0);
    expect(await loadImage(page, unseenCover)).toBe(0);
  });

  test("de la biblioteca a una ficha sin conexión", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await goOffline(page);
    await page.goto("/library");

    await page.getByRole("link", { name: "Ver la ficha de Hades" }).click();

    await page.waitForURL("**/games/**");
    await expect(page.getByRole("heading", { level: 1, name: "Hades" })).toBeVisible();
    await expect(page.getByText(DETAIL_MISSING)).toBeVisible();
  });

  test("Agregar sin conexión muestra que necesita conexión", async ({ page }) => {
    await signInAsNewAccount(page);
    await addFromIgdb(page, "hades", "Hades");
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto("/add");

    await expect(page.getByText(es("offline.needsConnection.offline"))).toBeVisible();
  });

  test("sin desplazamiento horizontal a 360 px con el aviso", async ({ page }) => {
    await page.setViewportSize(NARROW);
    await signInAsNewAccount(page);
    await addFromIgdb(page, "sid", "Sid Meier's Civilization VI");
    await saveOfflineCopy(page);
    await advanceClock(page, HOURS_AGO);
    await goOffline(page);

    await page.goto("/library");

    await expect(page.getByText(OFFLINE_BANNER)).toBeVisible();
    await expectNoHorizontalScroll(page, "la biblioteca sin conexión");
  });

});

/** Como `addFromIgdb`, con la pantalla en inglés. */
async function addFromIgdbInEnglish(page: Page): Promise<string> {
  await page.goto("/add");
  await page.getByRole("searchbox", { name: en("add.searchLabel") }).fill("hades");
  const row = page.getByRole("listitem").filter({ has: page.getByText("Hades", { exact: true }) });
  await row.getByRole("button", { name: en("add.result.add") }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: en("add.form.save") }).click();
  const added = row.getByRole("link", { name: en("add.result.added") });
  await expect(added).toBeVisible();
  return (await added.getAttribute("href")) ?? "";
}

/** Un `beforeinstallprompt` como el de Chrome, que anota si se abrió la instalación. */
function fakeInstallPrompt(): void {
  const send = () => {
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: () => {
        (window as unknown as { installOpened: boolean }).installOpened = true;
        return Promise.resolve();
      },
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    });
    window.dispatchEvent(event);
  };
  // Chrome lo manda una vez que la página cargó; se repite por si React todavía no escuchaba.
  window.addEventListener("load", () => {
    for (const delay of [500, 1500, 3000]) {
      setTimeout(send, delay);
    }
  });
}

/** Como la app abierta desde su ícono: `display-mode: standalone`. */
function fakeStandalone(): void {
  const original = window.matchMedia.bind(window);
  window.matchMedia = (query: string) =>
    query === "(display-mode: standalone)" ? ({ ...original(query), matches: true } as MediaQueryList) : original(query);
}

test.describe("Instalar la app desde Ajustes", () => {
  test("Instalar desde Ajustes", async ({ page }) => {
    await page.addInitScript(fakeInstallPrompt);
    await signInAsNewAccount(page);

    await page.goto("/settings/account");
    const button = page.getByRole("button", { name: "Instalar la app" });
    await button.click();

    expect(await page.evaluate(() => (window as unknown as { installOpened?: boolean }).installOpened)).toBe(true);
    expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
  });

  test("Ya instalada", async ({ page }) => {
    await page.addInitScript(fakeStandalone);
    await signInAsNewAccount(page);

    await page.goto("/settings/account");

    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Instalar la app" })).toHaveCount(0);
  });

  test("sin poder instalar, dice en qué navegadores se puede", async ({ page }) => {
    await signInAsNewAccount(page);

    await page.goto("/settings/account");

    await expect(page.getByText(es("settings.install.unsupported"))).toBeVisible();
  });

});

test.describe("Instalar la app desde Ajustes en iPhone", () => {
  test.use({ userAgent: IPHONE_SAFARI });

  test("Pasos en iPhone", async ({ page }) => {
    await signInAsNewAccount(page);

    await page.goto("/settings/account");

    await expect(page.getByText(es("settings.install.iosSteps"))).toBeVisible();
    await expect(page.getByRole("button", { name: "Instalar la app" })).toHaveCount(0);
  });

});

test.describe("sin conexión e instalar, en inglés", { tag: "@i18n" }, () => {
  // Ingresa con el navegador en español: así lo que se ve en inglés sale de la elección en Ajustes.
  test.use({ locale: "es-AR" });

  test("el aviso y la ficha nunca abierta", async ({ page }) => {
    await signInAsNewAccount(page);
    await switchToEnglish(page);
    const hades = await addFromIgdbInEnglish(page);
    await saveOfflineCopy(page);
    await advanceClock(page, HOURS_AGO);
    await goOffline(page);

    await page.goto(hades);

    await expect(
      page.getByText(en("offline.banner.offlineWithAge", { age: en("offline.age.hours", { count: HOURS_AGO }) })),
    ).toBeVisible();
    await expect(page.getByText(en("offline.detailMissing"))).toBeVisible();
  });

  test("Instalar desde Ajustes", async ({ page }) => {
    await page.addInitScript(fakeInstallPrompt);
    await signInAsNewAccount(page);
    await switchToEnglish(page);

    await page.goto("/settings/account");

    await expect(page.getByRole("button", { name: en("settings.install.button") })).toBeVisible();
  });

  test.describe("en iPhone", () => {
    test.use({ userAgent: IPHONE_SAFARI });

    test("Pasos en iPhone", async ({ page }) => {
      await signInAsNewAccount(page);
      await switchToEnglish(page);

      await page.goto("/settings/account");

      await expect(page.getByText(en("settings.install.iosSteps"))).toBeVisible();
    });
  });
});

test.describe("nombre e ícono", () => {
  test("Pestaña del navegador", async ({ page }) => {
    await signIn(page);

    const iconHref = await page.locator('link[rel="icon"]').first().getAttribute("href");

    await expect(page).toHaveTitle(APP_NAME);
    const icon = await page.request.get(iconHref ?? "");
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("franja sin conexión", () => {
  test("Aviso sin conexión", async ({ page }) => {
    await signInAsNewAccount(page);
    await saveOfflineCopy(page);
    await goOffline(page);

    await page.goto("/library");

    const banner = page.getByRole("status").filter({ hasText: es("offline.banner.offline").split(".")[0] });
    await expect(banner).toBeVisible();
    const iconColor = await banner.locator("svg").evaluate((icon) => getComputedStyle(icon).color);
    expect(iconColor).toBe(WARNING_ORANGE);
    const bannerBox = await banner.boundingBox();
    const barBox = await page.getByRole("banner").boundingBox();
    expect(bannerBox?.y ?? Infinity).toBeLessThan(barBox?.y ?? 0);
  });
});
