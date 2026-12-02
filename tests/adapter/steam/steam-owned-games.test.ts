import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { SteamGamesPrivateError, SteamTimeoutError, SteamUnavailableError } from "@/adapter/steam/errors";
import { createSteamAdapter } from "@/adapter/steam/steam-adapter";

const STEAM_URL = "https://steam.test";
const API_KEY = "clave-secreta-de-steam";
const OWNED_GAMES = `${STEAM_URL}/IPlayerService/GetOwnedGames/v1/`;
const STEAM_ID = "76561197960287930";

// La forma es la de Steam real (tasks.md 4.1): `playtime_2weeks` solo viene si se jugó en las últimas dos semanas.
const ACCOUNT = {
  response: {
    game_count: 3,
    games: [
      { appid: 1145360, name: "Hades", playtime_forever: 780, playtime_2weeks: 180, rtime_last_played: 1764460800 },
      { appid: 504230, name: "Celeste", playtime_forever: 0, img_icon_url: "abc" },
      { appid: 440, name: "Team Fortress 2", has_community_visible_stats: true },
    ],
  },
};

const server = setupServer();
const warn = vi.spyOn(console, "warn");

function adapter(timeoutMs?: number) {
  return createSteamAdapter({ getEnv: () => ({ STEAM_API_KEY: API_KEY, STEAM_API_URL: STEAM_URL }), timeoutMs });
}

function respond(body: unknown, status = 200) {
  server.use(http.get(OWNED_GAMES, () => HttpResponse.json(body as object, { status })));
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

describe("listOwnedGames", () => {
  it("devuelve cada juego con sus horas y las de las últimas dos semanas", async () => {
    respond(ACCOUNT);

    const games = await adapter().listOwnedGames(STEAM_ID);

    expect(games).toEqual([
      { appId: "1145360", title: "Hades", playtimeMinutes: 780, recentMinutes: 180 },
      { appId: "504230", title: "Celeste", playtimeMinutes: 0, recentMinutes: 0 },
      { appId: "440", title: "Team Fortress 2", playtimeMinutes: 0, recentMinutes: 0 },
    ]);
  });

  it("deja el appid como nombre si Steam no manda el nombre", async () => {
    respond({ response: { game_count: 1, games: [{ appid: 620, playtime_forever: 12 }] } });

    const games = await adapter().listOwnedGames(STEAM_ID);

    expect(games).toEqual([{ appId: "620", title: "Steam 620", playtimeMinutes: 12, recentMinutes: 0 }]);
  });

  it("da SteamGamesPrivateError con un perfil privado", async () => {
    respond({ response: {} });

    const request = adapter().listOwnedGames(STEAM_ID);

    await expect(request).rejects.toBeInstanceOf(SteamGamesPrivateError);
  });

  it("da SteamUnavailableError con un 5xx", async () => {
    respond({}, 502);

    const request = adapter().listOwnedGames(STEAM_ID);

    await expect(request).rejects.toBeInstanceOf(SteamUnavailableError);
  });

  it("da SteamTimeoutError si Steam no responde a tiempo", async () => {
    server.use(
      http.get(OWNED_GAMES, async () => {
        await delay(200);
        return HttpResponse.json(ACCOUNT);
      }),
    );

    const request = adapter(20).listOwnedGames(STEAM_ID);

    await expect(request).rejects.toBeInstanceOf(SteamTimeoutError);
  });

  it("no deja la clave en ningún log", async () => {
    server.use(http.get(OWNED_GAMES, () => HttpResponse.error()));
    await adapter().listOwnedGames(STEAM_ID).catch(() => undefined);

    respond({}, 500);
    await adapter().listOwnedGames(STEAM_ID).catch(() => undefined);

    expect(warn).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(warn.mock.calls)).not.toContain(API_KEY);
  });
});
