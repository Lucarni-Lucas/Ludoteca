import { describe, expect, it, vi } from "vitest";

import { noticeTexts } from "@/i18n/notice-texts";
import type { Locale } from "@/model/account/locale";
import { DEFAULT_NOTICE_SETTINGS, type NoticeSettings } from "@/model/account/settings";
import type { LibraryGame } from "@/model/game/library-game";
import type { ResolvedEpicFreeGame } from "@/model/notification/epic-free";
import { sentKey } from "@/model/notification/notice";
import type { Subscription } from "@/model/subscription/subscription";
import { createNoticeService } from "@/service/notification/notice-service";
import { createClock } from "@/shared/clock";

import { buildCopy, buildGame, statusByKey } from "../../model/game/library-fixtures";
import { prepaid, renewing } from "../../model/subscription/fixtures";
import { CELU, createFakeDevices, createFakePush, PC } from "./fakes";

const LUCIA = "lucia";
const OTRA = "otra";
const NOV_15_MORNING = createClock(() => new Date("2025-11-15T13:20:00.000Z"));

const GAME_PASS = renewing({ id: "gp", name: "Game Pass", price: 1000, currency: "ARS", nextChargeOn: "2025-11-18" });
const UBISOFT = prepaid({ id: "ubi", name: "Ubisoft+", expiresOn: "2025-11-22" });
const FROSTPUNK_FREE: ResolvedEpicFreeGame = {
  offerId: "oferta",
  namespace: "ns",
  itemIds: [],
  imageNamespaces: [],
  title: "Frostpunk",
  storeUrl: "https://store.epicgames.com/p/frostpunk",
  startsAt: "2025-12-11T15:00:00.000Z",
  endsAt: "2025-12-18T15:00:00.000Z",
  key: "ns:oferta:2025-12-11T15:00:00.000Z",
  igdbId: 1001,
};

type Options = Readonly<{
  subscriptions?: Readonly<Record<string, readonly Subscription[]>>;
  devices?: ReturnType<typeof createFakeDevices>;
  push?: ReturnType<typeof createFakePush>;
  settings?: Readonly<Record<string, Readonly<{ notices?: Partial<NoticeSettings>; locale?: Locale | null }>>>;
  library?: Readonly<Record<string, readonly LibraryGame[]>>;
  freeGames?: readonly ResolvedEpicFreeGame[];
  clock?: ReturnType<typeof createClock>;
}>;

function build(options: Options = {}) {
  const sent = new Set<string>();
  const devices = options.devices ?? createFakeDevices([[LUCIA, CELU]]);
  const push = options.push ?? createFakePush();
  const subscriptions = { settleAll: vi.fn(async () => 0) };
  const epicFree = { resolveFreeGames: vi.fn(async () => options.freeGames ?? []) };
  const service = createNoticeService({
    subscriptions,
    subscriptionRepo: { listByUser: async (userId: string) => options.subscriptions?.[userId] ?? [] },
    devices,
    log: {
      listSentKeys: async (userId: string) => new Set([...sent].filter((key) => key.startsWith(`${userId}|`)).map((key) => key.split("|")[1])),
      claim: async (userId: string, kind: "charge" | "expiry" | "epic_free", key: string) => {
        const stored = `${userId}|${sentKey(kind, key)}`;
        const fresh = !sent.has(stored);
        sent.add(stored);
        return fresh;
      },
    },
    settingsRepo: {
      listNoticeSettings: async (userIds: readonly string[]) =>
        new Map(
          userIds.map((userId) => [
            userId,
            { notices: { ...DEFAULT_NOTICE_SETTINGS, ...options.settings?.[userId]?.notices }, locale: options.settings?.[userId]?.locale ?? null },
          ]),
        ),
    },
    library: { listLibrary: async (userId: string) => options.library?.[userId] ?? [] },
    epicFree,
    push,
    texts: noticeTexts,
    clock: options.clock ?? NOV_15_MORNING,
  });
  return { service, push, devices, subscriptions, epicFree };
}

describe("runSubscriptions", () => {
  it("Tres días antes", async () => {
    const { service, push } = build({ subscriptions: { [LUCIA]: [GAME_PASS] } });

    const first = await service.runSubscriptions();
    const second = await service.runSubscriptions();

    expect(push.sent.map(([, payload]) => payload.title)).toEqual(["Game Pass te cobra ARS 1000 en 3 días"]);
    expect(first).toEqual({ users: 1, sent: 1, failed: 0 });
    expect(second).toEqual({ users: 1, sent: 0, failed: 0 });
  });

  it("Cobro sin precio", async () => {
    const { service, push } = build({ subscriptions: { [LUCIA]: [{ ...GAME_PASS, price: null }] } });

    await service.runSubscriptions();

    expect(push.sent[0][1].title).toBe("Game Pass te cobra en 3 días");
  });

  it("Siete días antes", async () => {
    const { service, push } = build({ subscriptions: { [LUCIA]: [UBISOFT] } });

    await service.runSubscriptions();

    expect(push.sent[0][1].title).toBe("Ubisoft+ vence en 7 días y no se renueva");
  });

  it("Hora del aviso", async () => {
    const { service, push, subscriptions } = build({ subscriptions: { [LUCIA]: [GAME_PASS] } });

    await service.runSubscriptions();

    expect(subscriptions.settleAll).toHaveBeenCalledTimes(1);
    expect(push.sent).toHaveLength(1);
  });

  it("Activar en el celu", async () => {
    const { service, push } = build({ subscriptions: { [LUCIA]: [GAME_PASS] }, devices: createFakeDevices([[LUCIA, CELU]]) });

    await service.runSubscriptions();

    expect(push.sent.map(([endpoint]) => endpoint)).toEqual([CELU.endpoint]);
  });

  it("Desactivar en un dispositivo", async () => {
    const devices = createFakeDevices([[LUCIA, CELU], [LUCIA, PC]]);
    await devices.remove(LUCIA, PC.endpoint);
    const { service, push } = build({ subscriptions: { [LUCIA]: [GAME_PASS] }, devices });

    await service.runSubscriptions();

    expect(push.sent.map(([endpoint]) => endpoint)).toEqual([CELU.endpoint]);
  });

  it("llega a todos los dispositivos del usuario", async () => {
    const { service, push } = build({ subscriptions: { [LUCIA]: [GAME_PASS] }, devices: createFakeDevices([[LUCIA, CELU], [LUCIA, PC]]) });

    await service.runSubscriptions();

    expect(push.sent.map(([endpoint]) => endpoint)).toEqual([CELU.endpoint, PC.endpoint]);
  });

  it("un usuario en inglés recibe el texto en inglés", async () => {
    const { service, push } = build({ subscriptions: { [LUCIA]: [GAME_PASS] }, settings: { [LUCIA]: { locale: "en" } } });

    await service.runSubscriptions();

    expect(push.sent[0][1].title).toBe("Game Pass charges you ARS 1000 in 3 days");
  });

  it("borra el dispositivo que da 410 y sigue con los demás usuarios", async () => {
    const devices = createFakeDevices([[LUCIA, CELU], [OTRA, PC]]);
    const push = createFakePush({ gone: [CELU.endpoint] });
    const { service } = build({ subscriptions: { [LUCIA]: [GAME_PASS], [OTRA]: [GAME_PASS] }, devices, push });

    const summary = await service.runSubscriptions();

    expect(devices.rows()).toEqual([[OTRA, PC]]);
    expect(push.sent.map(([endpoint]) => endpoint)).toEqual([PC.endpoint]);
    expect(summary).toEqual({ users: 2, sent: 2, failed: 1 });
  });

  it("un usuario sin dispositivos no recibe ni anota nada", async () => {
    const { service, push } = build({ subscriptions: { [OTRA]: [GAME_PASS] } });

    const summary = await service.runSubscriptions();

    expect(push.sent).toEqual([]);
    expect(summary.users).toBe(1);
  });

  it("sin claves VAPID igual pone al día y no manda nada", async () => {
    const { service, push, subscriptions } = build({ subscriptions: { [LUCIA]: [GAME_PASS] }, push: createFakePush({ configured: false }) });

    const summary = await service.runSubscriptions();

    expect(subscriptions.settleAll).toHaveBeenCalled();
    expect(push.send).not.toHaveBeenCalled();
    expect(summary).toEqual({ users: 0, sent: 0, failed: 0 });
  });

  it("no le pide nada a Epic", async () => {
    const { service, epicFree } = build({ subscriptions: { [LUCIA]: [GAME_PASS] } });

    await service.runSubscriptions();

    expect(epicFree.resolveFreeGames).not.toHaveBeenCalled();
  });
});

describe("runEpicFree", () => {
  const frostpunk = buildGame({ id: "fp", title: "Frostpunk", igdbId: 1001, status: statusByKey("backlog") });

  it("Juego deseado gratis", async () => {
    const { service, push } = build({ freeGames: [FROSTPUNK_FREE], library: { [LUCIA]: [frostpunk] } });

    await service.runEpicFree();
    await service.runEpicFree();

    expect(push.sent.map(([, payload]) => [payload.title, payload.url])).toEqual([
      ["Frostpunk está gratis en Epic Games hasta el jue 18 dic", "https://store.epicgames.com/p/frostpunk"],
    ]);
  });

  it("Hora del aviso de Epic", async () => {
    const thursdayAfternoon = createClock(() => new Date("2025-12-11T17:10:00.000Z"));
    const { service, push, subscriptions } = build({ freeGames: [FROSTPUNK_FREE], library: { [LUCIA]: [frostpunk] }, clock: thursdayAfternoon });

    await service.runEpicFree();

    expect(push.sent).toHaveLength(1);
    expect(subscriptions.settleAll).not.toHaveBeenCalled();
  });

  it("Ya lo tiene", async () => {
    const owned = { ...frostpunk, copies: [buildCopy()] };
    const { service, push } = build({ freeGames: [FROSTPUNK_FREE], library: { [LUCIA]: [owned] } });

    await service.runEpicFree();

    expect(push.sent).toEqual([]);
  });

  it("con el interruptor apagado no le lee la biblioteca ni le avisa", async () => {
    const { service, push } = build({
      freeGames: [FROSTPUNK_FREE],
      library: { [LUCIA]: [frostpunk] },
      settings: { [LUCIA]: { notices: { notifyEpicFree: false } } },
    });

    await service.runEpicFree();

    expect(push.sent).toEqual([]);
  });

  it("sin gratis, o con Epic caído, no manda nada", async () => {
    const { service, push } = build({ freeGames: [], library: { [LUCIA]: [frostpunk] } });

    const summary = await service.runEpicFree();

    expect(summary).toEqual({ users: 0, sent: 0, failed: 0 });
    expect(push.sent).toEqual([]);
  });
});
