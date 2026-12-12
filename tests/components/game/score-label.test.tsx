import { screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { GameCard } from "@/components/game/GameCard";
import { ScoreControl } from "@/components/game/ScoreControl";
import type { Locale } from "@/model/account/locale";

import { buildGame } from "./game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

beforeAll(() => {
  // La barra del puntaje usa Radix Slider, que lo necesita, y jsdom no lo implementa.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

const HIGH = buildGame({ id: "hollow", title: "Hollow Knight", score: 9.8 });

function cardScore(): string {
  return screen.getByText("9.8").closest("span")?.textContent ?? "";
}

function renderControl(showLabel: boolean, score: number | null = 9.8, locale: Locale = "es") {
  renderWithIntl(<ScoreControl score={score} showLabel={showLabel} errorMessage={null} onSave={vi.fn()} />, { locale });
}

describe("la etiqueta del puntaje", () => {
  it("Puntaje alto: con el interruptor apagado no hay etiqueta", () => {
    renderWithIntl(<GameCard game={HIGH} />);

    expect(cardScore()).toBe("9.8/10");
    expect(screen.queryByText(/Excelente/)).not.toBeInTheDocument();
  });

  it("Puntaje alto: la ficha muestra «9.8» sin etiqueta", () => {
    renderControl(false);

    expect(screen.getByRole("textbox", { name: "Puntaje" })).toHaveValue("9.8");
    expect(screen.queryByText(/Excelente/)).not.toBeInTheDocument();
  });

  it("Puntaje con etiqueta: la tarjeta muestra «9.8/10 · Excelente»", () => {
    renderWithIntl(<GameCard game={HIGH} showScoreLabel />);

    expect(cardScore()).toBe("9.8/10 · Excelente");
  });

  it("Puntaje con etiqueta: la ficha muestra «9.8 · Excelente», también para lectores de pantalla", () => {
    renderControl(true);

    expect(screen.getByRole("textbox", { name: "Puntaje" })).toHaveValue("9.8");
    expect(screen.getByText("· Excelente", { exact: false, selector: "span" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("9.8 · Excelente");
  });

  it("un juego sin puntaje no muestra etiqueta", () => {
    renderWithIntl(<GameCard game={{ ...HIGH, score: null }} showScoreLabel />);
    renderControl(true, null);

    expect(screen.queryByText(/Excelente|Horrible/)).not.toBeInTheDocument();
  });

  it("el nombre del rango sale del idioma elegido", () => {
    renderControl(true, 10, "en");

    expect(screen.getByRole("status")).toHaveTextContent("10.0 · Masterpiece");
  });
});
