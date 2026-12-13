import { describe, expect, it } from "vitest";

import { newSnapshot, type OfflineSnapshot, ownerChanged, SNAPSHOT_VERSION, usableSnapshot } from "@/model/device/snapshot";

function snapshot(overrides: Partial<OfflineSnapshot> = {}): OfflineSnapshot {
  return {
    version: SNAPSHOT_VERSION,
    userId: "usuario-a",
    savedAt: "2026-12-12T10:00:00.000Z",
    locale: "es",
    avatarInitial: "L",
    showScoreLabel: true,
    statusGroups: [],
    games: [],
    ...overrides,
  };
}

describe("usableSnapshot", () => {
  it("usa la copia de esta versión", () => {
    const saved = snapshot();

    const usable = usableSnapshot(saved);

    expect(usable).toBe(saved);
  });

  it("no usa una copia de otra versión", () => {
    const saved = snapshot({ version: SNAPSHOT_VERSION - 1 });

    const usable = usableSnapshot(saved);

    expect(usable).toBeNull();
  });

  it("no tiene copia si no hay nada guardado", () => {
    const usable = usableSnapshot(null);

    expect(usable).toBeNull();
  });
});

describe("ownerChanged", () => {
  it("avisa cuando la copia nueva es de otra cuenta", () => {
    const saved = snapshot({ userId: "usuario-a" });

    const changed = ownerChanged(saved, snapshot({ userId: "usuario-b" }));

    expect(changed).toBe(true);
  });

  it("no cambia nada si la copia nueva es de la misma cuenta", () => {
    const saved = snapshot({ userId: "usuario-a" });

    const changed = ownerChanged(saved, snapshot({ userId: "usuario-a" }));

    expect(changed).toBe(false);
  });

  it("no cambia nada si no había copia", () => {
    const changed = ownerChanged(null, snapshot());

    expect(changed).toBe(false);
  });
});

describe("newSnapshot", () => {
  it("arma la copia con la versión de este deploy", () => {
    const data = {
      userId: "usuario-a",
      savedAt: "2026-12-12T10:00:00.000Z",
      locale: "es" as const,
      avatarInitial: "L",
      showScoreLabel: true,
      statusGroups: [],
      games: [],
    };

    const result = newSnapshot(data);

    expect(result).toEqual({ version: SNAPSHOT_VERSION, ...data });
  });
});
