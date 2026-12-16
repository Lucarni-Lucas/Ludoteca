import { describe, expect, it } from "vitest";

import {
  epicIdCandidates,
  type EpicPromotion,
  epicFreeNotices,
  freeNow,
  lastFreeDay,
  type ResolvedEpicFreeGame,
} from "@/model/notification/epic-free";
import { sentKey } from "@/model/notification/notice";

import { buildCopy, buildGame, statusByKey } from "../game/library-fixtures";

const THURSDAY_START = "2025-12-11T16:00:00.000Z";
const THURSDAY_END = "2025-12-18T16:00:00.000Z";
const NOW = new Date("2025-12-12T13:30:00.000Z");
const ENABLED = { notifyEpicFree: true };
const NOTHING_SENT = new Set<string>();

function promotion(overrides: Partial<EpicPromotion> = {}): EpicPromotion {
  return {
    offerId: "oferta-frostpunk",
    namespace: "ns-frostpunk",
    itemIds: ["item-frostpunk"],
    imageNamespaces: ["imagen-frostpunk"],
    title: "Frostpunk",
    offerType: "BASE_GAME",
    storeUrl: "https://store.epicgames.com/p/frostpunk",
    promotions: [{ startsAt: THURSDAY_START, endsAt: THURSDAY_END, paidPercentage: 0 }],
    ...overrides,
  };
}

function resolved(title: string, igdbId: number | null): ResolvedEpicFreeGame {
  const [free] = freeNow([promotion({ title, offerId: `oferta-${title}` })], NOW);
  return { ...free, igdbId };
}

const FROSTPUNK = resolved("Frostpunk", 1001);

describe("freeNow", () => {
  it("toma la promoción al 0 % aunque haya otra al 50 % a la vez", () => {
    const promotions = [
      promotion({
        promotions: [
          { startsAt: "2025-12-01T16:00:00.000Z", endsAt: "2025-12-20T16:00:00.000Z", paidPercentage: 50 },
          { startsAt: THURSDAY_START, endsAt: THURSDAY_END, paidPercentage: 0 },
        ],
      }),
    ];

    const free = freeNow(promotions, NOW);

    expect(free).toEqual([
      {
        offerId: "oferta-frostpunk",
        namespace: "ns-frostpunk",
        itemIds: ["item-frostpunk"],
        imageNamespaces: ["imagen-frostpunk"],
        title: "Frostpunk",
        storeUrl: "https://store.epicgames.com/p/frostpunk",
        startsAt: THURSDAY_START,
        endsAt: THURSDAY_END,
        key: `ns-frostpunk:oferta-frostpunk:${THURSDAY_START}`,
      },
    ]);
  });

  it("cuenta un gratis de fiestas con offerType OTHERS: solo se excluyen los complementos", () => {
    const promotions = [promotion({ title: "Skull and Bones Deluxe Edition", offerType: "OTHERS" })];

    const free = freeNow(promotions, NOW);

    expect(free.map((game) => game.title)).toEqual(["Skull and Bones Deluxe Edition"]);
  });

  it("no cuenta un descuento, una promoción próxima ni un complemento", () => {
    const promotions = [
      promotion({ promotions: [{ startsAt: THURSDAY_START, endsAt: THURSDAY_END, paidPercentage: 50 }] }),
      promotion({ promotions: [{ startsAt: "2025-12-18T16:00:00.000Z", endsAt: "2025-12-25T16:00:00.000Z", paidPercentage: 0 }] }),
      promotion({ offerType: "ADD_ON" }),
    ];

    const free = freeNow(promotions, NOW);

    expect(free).toEqual([]);
  });

  it("en el instante exacto del fin ya no es gratis", () => {
    const promotions = [promotion()];

    const free = freeNow(promotions, new Date(THURSDAY_END));

    expect(free).toEqual([]);
  });

  it("Hora del aviso de Epic", () => {
    const promotions = [promotion({ promotions: [{ startsAt: "2025-12-11T15:00:00.000Z", endsAt: "2025-12-18T15:00:00.000Z", paidPercentage: 0 }] })];

    const free = freeNow(promotions, new Date("2025-12-11T17:20:00.000Z"));

    expect(free).toHaveLength(1);
    expect(lastFreeDay(free[0].endsAt)).toBe("2025-12-18");
  });
});

describe("epicIdCandidates", () => {
  it("prueba el catálogo, los ítems, la oferta y el catálogo de las imágenes, sin repetir", () => {
    const [free] = freeNow([promotion({ imageNamespaces: ["0c05e0889c3e42a4be1d81077d6e653a", "ns-frostpunk"] })], NOW);

    const candidates = epicIdCandidates(free);

    expect(candidates).toEqual(["ns-frostpunk", "item-frostpunk", "oferta-frostpunk", "0c05e0889c3e42a4be1d81077d6e653a"]);
  });
});

describe("lastFreeDay", () => {
  it("si termina a medianoche en punto de Argentina, el último día es el anterior", () => {
    const endsAt = "2025-12-19T03:00:00.000Z";

    const day = lastFreeDay(endsAt);

    expect(day).toBe("2025-12-18");
  });
});

describe("epicFreeNotices", () => {
  it("Juego deseado gratis", () => {
    const frostpunk = buildGame({ id: "fp", title: "Frostpunk", igdbId: 1001, status: statusByKey("backlog") });

    const notices = epicFreeNotices([FROSTPUNK], [frostpunk], ENABLED, NOTHING_SENT);

    expect(notices).toEqual([
      {
        kind: "epic_free",
        key: FROSTPUNK.key,
        gameId: "fp",
        title: "Frostpunk",
        lastDay: "2025-12-18",
        storeUrl: "https://store.epicgames.com/p/frostpunk",
      },
    ]);
  });

  it("Ya lo tiene", () => {
    const hades = buildGame({ id: "hades", title: "Hades", igdbId: 2002, status: statusByKey("wishlist"), copies: [buildCopy()] });

    const notices = epicFreeNotices([resolved("Hades", 2002)], [hades], ENABLED, NOTHING_SENT);

    expect(notices).toEqual([]);
  });

  it("Lo juega por suscripción", () => {
    const forza = buildGame({
      id: "forza",
      title: "Forza Horizon 5",
      igdbId: 3003,
      status: statusByKey("backlog"),
      copies: [buildCopy({ storeName: "Game Pass", kind: "subscription" })],
    });

    const notices = epicFreeNotices([resolved("Forza Horizon 5", 3003)], [forza], ENABLED, NOTHING_SENT);

    expect(notices[0]).toMatchObject({ gameId: "forza", lastDay: "2025-12-18" });
  });

  it("no avisa un juego que está en Jugando", () => {
    const frostpunk = buildGame({ id: "fp", igdbId: 1001, status: statusByKey("playing") });

    const notices = epicFreeNotices([FROSTPUNK], [frostpunk], ENABLED, NOTHING_SENT);

    expect(notices).toEqual([]);
  });

  it("un juego cargado a mano cruza por su título sin mayúsculas ni acentos", () => {
    const manual = buildGame({ id: "manual", title: "FROSTPÚNK", igdbId: null, source: "manual" });

    const notices = epicFreeNotices([resolved("Frostpunk", null)], [manual], ENABLED, NOTHING_SENT);

    expect(notices[0]).toMatchObject({ gameId: "manual" });
  });

  it("un juego de IGDB no cruza por título si Epic no se pudo cruzar", () => {
    const frostpunk = buildGame({ id: "fp", title: "Frostpunk", igdbId: 1001 });

    const notices = epicFreeNotices([resolved("Frostpunk", null)], [frostpunk], ENABLED, NOTHING_SENT);

    expect(notices).toEqual([]);
  });

  it("con el interruptor apagado no avisa", () => {
    const frostpunk = buildGame({ id: "fp", igdbId: 1001 });

    const notices = epicFreeNotices([FROSTPUNK], [frostpunk], { notifyEpicFree: false }, NOTHING_SENT);

    expect(notices).toEqual([]);
  });

  it("no repite una promoción ya avisada, y la clave lleva la fecha de inicio", () => {
    const frostpunk = buildGame({ id: "fp", igdbId: 1001 });
    const sent = new Set([sentKey("epic_free", FROSTPUNK.key)]);

    const notices = epicFreeNotices([FROSTPUNK], [frostpunk], ENABLED, sent);

    expect(notices).toEqual([]);
    expect(FROSTPUNK.key).toContain(THURSDAY_START);
  });
});
