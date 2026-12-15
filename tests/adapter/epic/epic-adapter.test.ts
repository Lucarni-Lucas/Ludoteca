import { readFileSync } from "node:fs";
import path from "node:path";

import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { createEpicAdapter } from "@/adapter/epic/epic-adapter";
import { EpicUnavailableError } from "@/adapter/epic/errors";

const EPIC_URL = "https://epic.test/freeGamesPromotions";
// La respuesta real del 15 dic 2026 (tarea 5.1), con tres juegos más armados con su misma forma.
const SAMPLE = JSON.parse(readFileSync(path.join(import.meta.dirname, "epic-free-games-sample.json"), "utf8"));

const server = setupServer();
const warn = vi.spyOn(console, "warn");

function adapter(timeoutMs?: number) {
  return createEpicAdapter({ getEnv: () => ({ EPIC_FREE_GAMES_URL: EPIC_URL }), timeoutMs });
}

function respond(body: unknown, status = 200) {
  server.use(http.get(EPIC_URL, () => HttpResponse.json(body as object, { status })));
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  server.resetHandlers();
  warn.mockReset();
  warn.mockImplementation(() => undefined);
});

afterAll(() => {
  server.close();
  vi.restoreAllMocks();
});

describe("listPromotions", () => {
  it("pide los gratis de Argentina en inglés", async () => {
    const requested: URL[] = [];
    server.use(
      http.get(EPIC_URL, ({ request }) => {
        requested.push(new URL(request.url));
        return HttpResponse.json(SAMPLE);
      }),
    );

    await adapter().listPromotions();

    expect(Object.fromEntries(requested[0].searchParams)).toEqual({ locale: "en-US", country: "AR", allowCountries: "AR" });
  });

  it("trae el gratis de la respuesta real con su promoción y su página", async () => {
    respond(SAMPLE);

    const promotions = await adapter().listPromotions();

    expect(promotions.find((promotion) => promotion.title === "Skull and Bones Deluxe Edition")).toEqual({
      offerId: "641526672f1141f68b0c0d2ae293e523",
      namespace: "d5241c76f178492ea1540fce45616757",
      itemIds: ["8341d7c7e4534db7848cc428aa4cbe5a"],
      title: "Skull and Bones Deluxe Edition",
      offerType: "OTHERS",
      storeUrl: "https://store.epicgames.com/p/skull-and-bones--deluxe-edition",
      promotions: [{ startsAt: "2026-12-10T16:00:00.000Z", endsAt: "2026-12-17T16:00:00.000Z", paidPercentage: 0 }],
    });
  });

  it("arma la página con el pageSlug de productHome y, sin página propia, usa la de los gratis", async () => {
    respond(SAMPLE);

    const promotions = await adapter().listPromotions();

    const urls = Object.fromEntries(promotions.map((promotion) => [promotion.title, promotion.storeUrl]));
    expect(urls["Frostpunk"]).toBe("https://store.epicgames.com/p/frostpunk");
    expect(urls["Mystery Game 2 - Holiday Sale 2026"]).toBe("https://store.epicgames.com/free-games");
  });

  it("no trae las próximas como vigentes y deja sin promociones a una con promotions null", async () => {
    respond(SAMPLE);

    const promotions = await adapter().listPromotions();

    const byTitle = Object.fromEntries(promotions.map((promotion) => [promotion.title, promotion.promotions]));
    expect(byTitle["Mystery Game 2 - Holiday Sale 2026"]).toEqual([]);
    expect(byTitle["Hades"]).toEqual([]);
    expect(byTitle["Frostpunk"]).toHaveLength(2);
  });

  it("descarta un juego con otra forma sin tirar abajo los demás", async () => {
    const elements = SAMPLE.data.Catalog.searchStore.elements;
    respond({ data: { Catalog: { searchStore: { elements: [{ title: 42 }, ...elements] } } } });

    const promotions = await adapter().listPromotions();

    expect(promotions).toHaveLength(elements.length);
    expect(warn).toHaveBeenCalled();
  });

  it("una respuesta sin elements da EpicUnavailableError", async () => {
    respond({ errors: [{ message: "algo falló" }] });

    const request = adapter().listPromotions();

    await expect(request).rejects.toBeInstanceOf(EpicUnavailableError);
  });

  it.each([429, 500, 503])("un %s da EpicUnavailableError", async (status) => {
    respond({}, status);

    const request = adapter().listPromotions();

    await expect(request).rejects.toBeInstanceOf(EpicUnavailableError);
  });

  it("si Epic no responde a tiempo da EpicUnavailableError", async () => {
    server.use(
      http.get(EPIC_URL, async () => {
        await delay(200);
        return HttpResponse.json(SAMPLE);
      }),
    );

    const request = adapter(20).listPromotions();

    await expect(request).rejects.toBeInstanceOf(EpicUnavailableError);
  });

  it("una respuesta que no es JSON da EpicUnavailableError", async () => {
    server.use(http.get(EPIC_URL, () => new HttpResponse("<html>", { status: 200 })));

    const request = adapter().listPromotions();

    await expect(request).rejects.toBeInstanceOf(EpicUnavailableError);
  });
});
