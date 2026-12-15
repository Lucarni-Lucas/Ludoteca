import { readFileSync } from "node:fs";
import path from "node:path";

import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { createEpicAdapter } from "@/adapter/epic/epic-adapter";
import { EpicUnavailableError } from "@/adapter/epic/errors";
import type { EpicPromotion } from "@/model/notification/epic-free";

const EPIC_URL = "https://epic.test/freeGamesPromotions";

function sample(name: string): { data: { Catalog: { searchStore: { elements: unknown[] } } } } {
  return JSON.parse(readFileSync(path.join(import.meta.dirname, name), "utf8"));
}

// Una semana normal, con la forma de la respuesta real publicada de Tandem (2023) y juegos armados igual.
const NORMAL_WEEK = sample("epic-free-games-sample.json");
// La respuesta real del 15 dic 2026 (tarea 5.1): los gratis de fiestas, envueltos por Epic.
const HOLIDAY_SALE = sample("epic-holiday-sale-sample.json");

const server = setupServer();
const warn = vi.spyOn(console, "warn");

function adapter(timeoutMs?: number) {
  return createEpicAdapter({ getEnv: () => ({ EPIC_FREE_GAMES_URL: EPIC_URL }), timeoutMs });
}

function respond(body: unknown, status = 200) {
  server.use(http.get(EPIC_URL, () => HttpResponse.json(body as object, { status })));
}

function byTitle(promotions: readonly EpicPromotion[], title: string): EpicPromotion | undefined {
  return promotions.find((promotion) => promotion.title === title);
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

describe("listPromotions en una semana normal", () => {
  it("pide los gratis de Argentina en inglés", async () => {
    const requested: URL[] = [];
    server.use(
      http.get(EPIC_URL, ({ request }) => {
        requested.push(new URL(request.url));
        return HttpResponse.json(NORMAL_WEEK);
      }),
    );

    await adapter().listPromotions();

    expect(Object.fromEntries(requested[0].searchParams)).toEqual({ locale: "en-US", country: "AR", allowCountries: "AR" });
  });

  it("trae cada juego con sus IDs, la página de productHome y sus promociones", async () => {
    respond(NORMAL_WEEK);

    const promotions = await adapter().listPromotions();

    expect(byTitle(promotions, "Tandem: A Tale of Shadows")).toEqual({
      offerId: "9142916d80f54720b01f8f62b21014be",
      namespace: "d1a3ff292b2f4ee289a83d7a91ae3458",
      itemIds: ["7c02053bfee24d028aa1bec03edd6a82"],
      imageNamespaces: ["d1a3ff292b2f4ee289a83d7a91ae3458"],
      title: "Tandem: A Tale of Shadows",
      offerType: "BASE_GAME",
      storeUrl: "https://store.epicgames.com/p/tandem-a-tale-of-shadows-c3f55e",
      promotions: [
        { startsAt: "2026-11-19T16:00:00.000Z", endsAt: "2026-11-26T16:00:00.000Z", paidPercentage: 50 },
        { startsAt: "2026-11-12T16:00:00.000Z", endsAt: "2026-11-19T16:00:00.000Z", paidPercentage: 0 },
      ],
    });
  });

  it("no trae las próximas como vigentes y deja sin promociones a una con promotions null", async () => {
    respond(NORMAL_WEEK);

    const promotions = await adapter().listPromotions();

    expect(byTitle(promotions, "Hades")?.promotions).toEqual([]);
    expect(byTitle(promotions, "Celeste")?.promotions).toEqual([]);
  });

  it("trae los complementos con su tipo: el modelo los deja afuera", async () => {
    respond(NORMAL_WEEK);

    const promotions = await adapter().listPromotions();

    expect(byTitle(promotions, "Frostpunk: The Rifts")?.offerType).toBe("ADD_ON");
  });
});

describe("listPromotions en los gratis de fiestas", () => {
  it("trae el gratis envuelto por Epic con offerType OTHERS, su productSlug y el catálogo de sus imágenes", async () => {
    respond(HOLIDAY_SALE);

    const promotions = await adapter().listPromotions();

    expect(byTitle(promotions, "Skull and Bones Deluxe Edition")).toEqual({
      offerId: "641526672f1141f68b0c0d2ae293e523",
      namespace: "d5241c76f178492ea1540fce45616757",
      itemIds: ["8341d7c7e4534db7848cc428aa4cbe5a"],
      imageNamespaces: ["0c05e0889c3e42a4be1d81077d6e653a", "d5241c76f178492ea1540fce45616757"],
      title: "Skull and Bones Deluxe Edition",
      offerType: "OTHERS",
      storeUrl: "https://store.epicgames.com/p/skull-and-bones--deluxe-edition",
      promotions: [{ startsAt: "2026-12-10T16:00:00.000Z", endsAt: "2026-12-17T16:00:00.000Z", paidPercentage: 0 }],
    });
  });

  it("al «Mystery Game», con el texto «[]» como productSlug, le da la página de los gratis", async () => {
    respond(HOLIDAY_SALE);

    const promotions = await adapter().listPromotions();

    expect(byTitle(promotions, "Mystery Game 2 - Holiday Sale 2026")).toMatchObject({
      storeUrl: "https://store.epicgames.com/free-games",
      promotions: [],
    });
  });
});

describe("listPromotions cuando algo falla", () => {
  it("descarta un juego con otra forma sin tirar abajo los demás", async () => {
    const elements = NORMAL_WEEK.data.Catalog.searchStore.elements;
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
        return HttpResponse.json(NORMAL_WEEK);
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
