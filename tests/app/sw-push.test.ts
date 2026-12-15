import { describe, expect, it } from "vitest";

import { notificationFromPush, opensInApp, safeTarget, urlToOpen } from "@/app/sw-push";

const ORIGIN = "https://ludoteca.vercel.app";

function content(url: string, tag = "charge:gp:2025-11-18") {
  return JSON.stringify({ title: "Game Pass te cobra ARS 1000 en 3 días", body: "El 18 nov", url, tag });
}

describe("notificationFromPush", () => {
  it("un aviso de cobro abre Suscripciones y lleva la clave del aviso como tag", () => {
    const text = content("/subscriptions");

    const shown = notificationFromPush(text, ORIGIN);

    expect(shown).toEqual({
      title: "Game Pass te cobra ARS 1000 en 3 días",
      options: { body: "El 18 nov", tag: "charge:gp:2025-11-18", icon: "/icon/192", data: { url: `${ORIGIN}/subscriptions` } },
    });
  });

  it("un aviso de Epic abre la página del juego en Epic", () => {
    const text = content("https://store.epicgames.com/p/frostpunk", "epic_free:ns:oferta");

    const shown = notificationFromPush(text, ORIGIN);

    expect(shown.options.data.url).toBe("https://store.epicgames.com/p/frostpunk");
  });

  it("una dirección de otro sitio abre la app", () => {
    const texts = [content("https://otro-sitio.test/robo"), content("//otro-sitio.test/robo"), content("javascript:alert(1)")];

    const urls = texts.map((text) => notificationFromPush(text, ORIGIN).options.data.url);

    expect(urls).toEqual([`${ORIGIN}/`, `${ORIGIN}/`, `${ORIGIN}/`]);
  });

  it("un contenido roto o vacío muestra un aviso genérico de Ludoteca sin romper", () => {
    const texts = ["no es json", JSON.stringify({ title: 3 }), null];

    const shown = texts.map((text) => notificationFromPush(text, ORIGIN));

    shown.forEach((value) => expect(value).toMatchObject({ title: "Ludoteca", options: { body: "", tag: "ludoteca", data: { url: `${ORIGIN}/` } } }));
  });
});

describe("urlToOpen y opensInApp", () => {
  it("abre lo guardado en la notificación, y la app si no hay nada", () => {
    const urls = [urlToOpen({ url: "/subscriptions" }, ORIGIN), urlToOpen(null, ORIGIN), urlToOpen({ url: 4 }, ORIGIN)];

    expect(urls).toEqual([`${ORIGIN}/subscriptions`, `${ORIGIN}/`, `${ORIGIN}/`]);
  });

  it("una ruta de la app va a una ventana de la app; la página de Epic, a una nueva", () => {
    const inApp = [opensInApp(`${ORIGIN}/subscriptions`, ORIGIN), opensInApp("https://store.epicgames.com/p/frostpunk", ORIGIN)];

    expect(inApp).toEqual([true, false]);
    expect(safeTarget("/settings/notices", ORIGIN)).toBe(`${ORIGIN}/settings/notices`);
  });
});
