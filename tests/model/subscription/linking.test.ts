import { describe, expect, it } from "vitest";

import { CopyNotLinkableError, CopyNotSubscriptionError } from "@/model/copy/errors";
import {
  assertLinkable,
  assertSubscriptionCopy,
  linkableCopies,
  type SubscriptionCopy,
  subscriptionGames,
} from "@/model/subscription/linking";

function subscriptionCopy(gameTitle: string, overrides: Partial<SubscriptionCopy> = {}): SubscriptionCopy {
  return {
    copyId: `copia-${gameTitle}`,
    gameId: `juego-${gameTitle}`,
    gameTitle,
    storeName: "Game Pass",
    kind: "subscription",
    lostAt: null,
    lostReason: null,
    subscriptionId: null,
    ...overrides,
  };
}

const FORZA = subscriptionCopy("Forza Horizon 5");
const HI_FI_RUSH = subscriptionCopy("Hi-Fi Rush");

describe("linkableCopies", () => {
  it("Vincular varias", () => {
    const copies = [HI_FI_RUSH, FORZA];

    const linkable = linkableCopies(copies);

    expect(linkable.map((copy) => copy.gameTitle)).toEqual(["Forza Horizon 5", "Hi-Fi Rush"]);
  });

  it("Nada para vincular", () => {
    const copies = [{ ...FORZA, subscriptionId: "gp" }, { ...HI_FI_RUSH, subscriptionId: "gp" }];

    const linkable = linkableCopies(copies);

    expect(linkable).toEqual([]);
  });

  it("no ofrece copias «Ya no lo tengo», de otro tipo ni vinculadas a otra suscripción", () => {
    const copies = [
      { ...FORZA, lostAt: "2025-10-01", lostReason: "left_catalog" as const },
      subscriptionCopy("Hades", { kind: "purchased" }),
      subscriptionCopy("Ori", { subscriptionId: "otra" }),
    ];

    const linkable = linkableCopies(copies);

    expect(linkable).toEqual([]);
  });
});

describe("subscriptionGames", () => {
  it("lista cada juego vigente una vez, por título", () => {
    const copies = [
      subscriptionCopy("Ori", { subscriptionId: "gp" }),
      { ...FORZA, subscriptionId: "gp" },
      { ...FORZA, copyId: "otra-copia-forza", subscriptionId: "gp" },
      { ...HI_FI_RUSH, subscriptionId: "gp", lostAt: "2025-10-01", lostReason: "left_catalog" as const },
      subscriptionCopy("Halo", { subscriptionId: "otra" }),
    ];

    const games = subscriptionGames(copies, "gp");

    expect(games.map((game) => game.title)).toEqual(["Forza Horizon 5", "Ori"]);
  });
});

describe("assertSubscriptionCopy y assertLinkable", () => {
  it("no vincula una copia Comprado", () => {
    const copy = subscriptionCopy("Hades", { kind: "purchased" });

    const assert = () => assertSubscriptionCopy(copy);

    expect(assert).toThrow(CopyNotSubscriptionError);
  });

  it("no vincula ninguna si alguna ya está vinculada", () => {
    const copies = [FORZA, { ...HI_FI_RUSH, subscriptionId: "otra" }];

    const assert = () => assertLinkable(copies);

    expect(assert).toThrow(CopyNotLinkableError);
  });

  it("deja vincular copias Suscripción vigentes y sin vincular", () => {
    const copies = [FORZA, HI_FI_RUSH];

    const assert = () => assertLinkable(copies);

    expect(assert).not.toThrow();
  });
});
