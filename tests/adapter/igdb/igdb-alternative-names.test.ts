import { delay, http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { IgdbTimeoutError, IgdbUnavailableError } from "@/adapter/igdb/errors";
import { createIgdbAdapter, type IgdbAdapter } from "@/adapter/igdb/igdb-adapter";
import { logger } from "@/shared/logger";

import { createMemoryTokenStore, ENV, IGDB_URL, server } from "./igdb-server";

const NOW = Date.parse("2026-12-09T12:00:00Z");
const VALID_TOKEN = { accessToken: "token-guardado", expiresAt: "2027-01-01T00:00:00.000Z" };
const GAMES = `${IGDB_URL}/games`;
const TIME_TO_BEAT = `${IGDB_URL}/game_time_to_beats`;
const NO_PACING = { intervalMs: 0, now: () => 0, sleep: async () => undefined };

// La forma que devuelve IGDB real para Grand Theft Auto V (verificada el 9 dic 2026).
const GTA_V = {
  id: 1020,
  name: "Grand Theft Auto V",
  alternative_names: [
    { id: 89445, name: "GTA V" },
    { id: 89447, name: "GTA 5" },
    { id: 90133, name: "그랜드 테프트 오토 V " },
  ],
};

function adapterWith(timeoutMs?: number): IgdbAdapter {
  return createIgdbAdapter({
    getEnv: () => ENV,
    tokenStore: createMemoryTokenStore(VALID_TOKEN),
    timeoutMs,
    now: () => NOW,
    pacing: NO_PACING,
  });
}

/** Responde a `/games` con los juegos pedidos por id y anota cada cuerpo. */
function serveGames(games: ReadonlyArray<Record<string, unknown> & { id: number }>): string[] {
  const asked: string[] = [];
  server.use(
    http.post(GAMES, async ({ request }) => {
      const body = await request.text();
      asked.push(body);
      const ids = (/where id = \(?([\d,]+)\)?;/.exec(body)?.[1] ?? "").split(",").map(Number);
      return HttpResponse.json(games.filter((game) => ids.includes(game.id)));
    }),
    http.post(TIME_TO_BEAT, () => HttpResponse.json([])),
  );
  return asked;
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
  vi.spyOn(logger, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
  vi.restoreAllMocks();
});

describe("nombres alternativos en los datos de un juego", () => {
  it("getGame los pide y los trae sin espacios de más", async () => {
    const asked = serveGames([GTA_V]);

    const game = await adapterWith().getGame(1020);

    expect(asked[0]).toContain("alternative_names.name");
    expect(game?.alternativeNames).toEqual(["GTA V", "GTA 5", "그랜드 테프트 오토 V"]);
  });

  it("getGame no trae el campo si IGDB no tiene ninguno", async () => {
    serveGames([{ id: 100, name: "Hades" }]);

    const game = await adapterWith().getGame(100);

    expect(game).not.toHaveProperty("alternativeNames");
  });

  it("getGamesData los pide y los trae", async () => {
    const asked = serveGames([GTA_V, { id: 100, name: "Hades" }]);

    const games = await adapterWith().getGamesData([1020, 100]);

    expect(asked[0]).toContain("alternative_names.name");
    expect(games.get(1020)?.alternativeNames).toEqual(["GTA V", "GTA 5", "그랜드 테프트 오토 V"]);
    expect(games.get(100)).not.toHaveProperty("alternativeNames");
  });
});

describe("getAlternativeNames", () => {
  it("pide varios juegos en un solo pedido y trae los nombres de cada uno", async () => {
    const asked = serveGames([GTA_V, { id: 100, name: "Hades" }]);

    const found = await adapterWith().getAlternativeNames([1020, 100]);

    expect(asked).toEqual(["fields alternative_names.name; where id = (1020,100); limit 500;"]);
    expect(found).toEqual([
      { igdbId: 1020, names: ["GTA V", "GTA 5", "그랜드 테프트 오토 V"] },
      { igdbId: 100, names: [] },
    ]);
  });

  it("no trae los juegos que IGDB no devuelve", async () => {
    serveGames([]);

    const found = await adapterWith().getAlternativeNames([999_999]);

    expect(found).toEqual([]);
  });

  it("parte en pedidos de a 500", async () => {
    const asked = serveGames([]);
    const ids = Array.from({ length: 501 }, (_, index) => index + 1);

    await adapterWith().getAlternativeNames(ids);

    expect(asked).toHaveLength(2);
    expect(asked[1]).toContain("where id = (501);");
  });

  it("convierte un 5xx en un error propio", async () => {
    server.use(http.post(GAMES, () => HttpResponse.json({ message: "error" }, { status: 503 })));

    const found = adapterWith().getAlternativeNames([1020]);

    await expect(found).rejects.toBeInstanceOf(IgdbUnavailableError);
  });

  it("convierte un timeout en un error propio", async () => {
    server.use(
      http.post(GAMES, async () => {
        await delay("infinite");
        return HttpResponse.json([]);
      }),
    );

    const found = adapterWith(20).getAlternativeNames([1020]);

    await expect(found).rejects.toBeInstanceOf(IgdbTimeoutError);
  });
});
