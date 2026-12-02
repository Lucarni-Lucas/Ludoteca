import { describe, expect, it } from "vitest";

import { currentFailure, noticesSince, type SyncConnection } from "@/model/store/store-connection";
import { splitNotices } from "@/model/store/steam-sync";

function connection(values: Partial<SyncConnection>): SyncConnection {
  return {
    storeId: "steam",
    accountId: "76561197960287930",
    lastSyncedAt: null,
    initialLoadAt: null,
    lastSyncFailedAt: null,
    lastSyncFailure: null,
    noticeSeenAt: null,
    connectedAt: "2026-11-20T12:00:00.000Z",
    ...values,
  };
}

describe("currentFailure", () => {
  it("muestra la falla cuando es más nueva que la última sincronización", () => {
    const value = connection({ lastSyncedAt: "2026-11-29T09:00:00.000Z", lastSyncFailedAt: "2026-11-30T09:00:00.000Z", lastSyncFailure: "unavailable" });

    const failure = currentFailure(value);

    expect(failure).toBe("unavailable");
  });

  it("no muestra una falla que una sincronización posterior ya dejó atrás", () => {
    const value = connection({ lastSyncedAt: "2026-11-30T10:00:00.000Z", lastSyncFailedAt: "2026-11-30T09:00:00.000Z", lastSyncFailure: "private" });

    const failure = currentFailure(value);

    expect(failure).toBeNull();
  });

  it("muestra la falla de una cuenta que nunca sincronizó", () => {
    const value = connection({ lastSyncFailedAt: "2026-11-30T09:00:00.000Z", lastSyncFailure: "private" });

    const failure = currentFailure(value);

    expect(failure).toBe("private");
  });
});

describe("noticesSince", () => {
  it("toma el último «Entendido» y, si no hubo, la conexión", () => {
    const seen = connection({ noticeSeenAt: "2026-11-29T09:00:00.000Z" });

    const dates = [noticesSince(seen), noticesSince(connection({}))];

    expect(dates).toEqual(["2026-11-29T09:00:00.000Z", "2026-11-20T12:00:00.000Z"]);
  });
});

describe("splitNotices", () => {
  it("separa los juegos nuevos de las copias sumadas a juegos que ya estaban", () => {
    const notices = [
      { title: "Celeste", newGame: true },
      { title: "Sid Meier's Civilization VI", newGame: false },
    ];

    const split = splitNotices(notices);

    expect(split).toEqual({ newGames: ["Celeste"], newCopies: ["Sid Meier's Civilization VI"] });
  });
});
