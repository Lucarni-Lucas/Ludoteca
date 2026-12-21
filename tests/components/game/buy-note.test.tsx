import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CheckBuy } from "@/components/check/CheckBuy";
import { GameCard } from "@/components/game/GameCard";
import type { PriceSeen } from "@/model/game/price-seen";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { buildCopy, buildGame } from "./game-fixtures";

const TODAY = "2026-12-09";

function seen(overrides: Partial<PriceSeen> = {}): PriceSeen {
  return {
    id: "balatro-steam",
    storeId: "steam",
    storeName: "Steam",
    url: "https://store.steampowered.com/app/2379780",
    price: 1000,
    currency: "ARS",
    seenOn: "2026-11-05",
    addedAt: "2026-11-05T12:00:00.000Z",
    ...overrides,
  };
}

/** Lo que dice la ventanita del carrito. Está en la página aunque esté cerrada. */
function buyNote(name: string): string | null {
  const cart = screen.getByRole("button", { name });
  return document.getElementById(cart.getAttribute("popovertarget") ?? "")?.textContent ?? null;
}

describe("«Dónde comprarlo» en la tarjeta", () => {
  it("Tarjeta de la biblioteca", () => {
    const balatro = buildGame({ title: "Balatro", pricesSeen: [seen()] });

    renderWithIntl(<GameCard game={balatro} />);

    expect(buyNote("Dónde comprar Balatro")).toBe("Dónde comprarlo: Steam · ARS 1000");
  });

  it("el carrito va fuera del link de la tarjeta", () => {
    const balatro = buildGame({ title: "Balatro", pricesSeen: [seen()] });

    renderWithIntl(<GameCard game={balatro} />);

    expect(screen.getByRole("button", { name: "Dónde comprar Balatro" }).closest("a")).toBeNull();
  });

  it("muestra lo anotado más recientemente", () => {
    const balatro = buildGame({
      title: "Balatro",
      pricesSeen: [seen({ id: "viejo", seenOn: "2026-09-01", price: 1200 }), seen({ id: "nuevo", price: 900 })],
    });

    renderWithIntl(<GameCard game={balatro} />);

    expect(buyNote("Dónde comprar Balatro")).toBe("Dónde comprarlo: Steam · ARS 900");
  });

  it("sin precio muestra solo la tienda", () => {
    const frostpunk = buildGame({
      title: "Frostpunk",
      pricesSeen: [seen({ storeName: "Microsoft Store", url: null, price: null, currency: null })],
    });

    renderWithIntl(<GameCard game={frostpunk} />);

    expect(buyNote("Dónde comprar Frostpunk")).toBe("Dónde comprarlo: Microsoft Store");
  });

  it("un juego propio con algo anotado no lo muestra", () => {
    const balatro = buildGame({ title: "Balatro", copies: [buildCopy()], pricesSeen: [seen()] });

    renderWithIntl(<GameCard game={balatro} />);

    expect(screen.queryByRole("button", { name: /^Dónde comprar/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Dónde comprarlo/)).not.toBeInTheDocument();
  });

  it("Nada anotado", () => {
    const frostpunk = buildGame({ title: "Frostpunk", pricesSeen: [] });

    renderWithIntl(<GameCard game={frostpunk} />);

    expect(screen.queryByRole("button", { name: /^Dónde comprar/ })).not.toBeInTheDocument();
  });

  it("en inglés usa el punto decimal", () => {
    const balatro = buildGame({ title: "Balatro", pricesSeen: [seen({ price: 19.99, currency: "USD" })] });

    renderWithIntl(<GameCard game={balatro} />, { locale: "en" });

    expect(buyNote("Where to buy Balatro")).toMatch(/Steam · USD 19\.99$/);
  });

  it("en español usa la coma decimal", () => {
    const balatro = buildGame({ title: "Balatro", pricesSeen: [seen({ price: 19.99, currency: "USD" })] });

    renderWithIntl(<GameCard game={balatro} />);

    expect(buyNote("Dónde comprar Balatro")).toMatch(/Steam · USD 19,99$/);
  });
});

describe("«Dónde comprarlo» en «¿Lo tengo?»", () => {
  it("muestra la tienda, el precio y cuándo se vio", () => {
    renderWithIntl(<CheckBuy gameId="balatro" seen={seen()} today={TODAY} />);

    expect(screen.getByText("Steam")).toBeInTheDocument();
    expect(screen.getByText("ARS 1000")).toBeInTheDocument();
    expect(screen.getByText("Visto el 5 nov")).toBeInTheDocument();
  });

  it("avisa que el precio es viejo", () => {
    renderWithIntl(<CheckBuy gameId="balatro" seen={seen({ seenOn: "2026-10-09" })} today={TODAY} />);

    expect(screen.getByText("Precio de hace 2 meses, puede haber cambiado")).toBeInTheDocument();
  });

  it("ofrece «Ir a la tienda» y «Editar» hacia la ficha", () => {
    renderWithIntl(<CheckBuy gameId="balatro" seen={seen()} today={TODAY} />);

    expect(screen.getByRole("link", { name: "Ir a la tienda" })).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute("href", "/games/balatro#buy");
  });

  it("sin link no ofrece «Ir a la tienda»", () => {
    renderWithIntl(<CheckBuy gameId="balatro" seen={seen({ url: null })} today={TODAY} />);

    expect(screen.queryByRole("link", { name: "Ir a la tienda" })).not.toBeInTheDocument();
  });
});
