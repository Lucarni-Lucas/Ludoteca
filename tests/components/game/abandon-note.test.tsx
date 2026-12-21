import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GameCard } from "@/components/game/GameCard";
import type { LibraryGame } from "@/model/game/library-game";

import { buildCopy, buildGame, statusByKey } from "./game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

const GTA: LibraryGame = buildGame({
  id: "gta",
  title: "Grand Theft Auto V",
  status: statusByKey("abandoned"),
  manualPlayedMinutes: 840,
  copies: [buildCopy()],
  abandonment: {
    reasons: [
      { name: "Me aburrió", systemKey: "bored" },
      { name: "Problemas técnicos", systemKey: "technical" },
    ],
  },
});

describe("el «i» del abandono en la tarjeta", () => {
  it("Tarjeta con motivo: el «i» muestra solo los motivos", () => {
    renderWithIntl(<GameCard game={GTA} />);

    const button = screen.getByRole("button", { name: "Por qué dejaste Grand Theft Auto V" });
    const popover = document.getElementById(button.getAttribute("popovertarget") ?? "");

    expect(popover).toHaveTextContent(/^Me aburrió · Problemas técnicos$/);
  });

  it("un motivo de fábrica sin renombrar se nombra en el idioma elegido", () => {
    renderWithIntl(<GameCard game={GTA} />, { locale: "en" });

    const button = screen.getByRole("button", { name: "Why you dropped Grand Theft Auto V" });
    const popover = document.getElementById(button.getAttribute("popovertarget") ?? "");

    expect(popover).toHaveTextContent(/^Got bored · Technical problems$/);
  });

  it("el «i» es un botón fuera del link de la tarjeta", () => {
    renderWithIntl(<GameCard game={GTA} />);

    const link = screen.getByRole("link", { name: "Ver la ficha de Grand Theft Auto V" });

    expect(within(link).queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Por qué dejaste/ }).closest("a")).toBeNull();
  });

  it("un juego sin abandono no lo muestra ni reserva su lugar", () => {
    const { container } = renderWithIntl(<GameCard game={{ ...GTA, abandonment: undefined }} />);

    expect(screen.queryByRole("button", { name: /^Por qué dejaste/ })).not.toBeInTheDocument();
    expect(container.querySelectorAll("button")).toHaveLength(1);
    expect(container.querySelector("article")).not.toHaveAttribute("style");
  });

  it("va al final del renglón de las copias, después de la tienda", () => {
    renderWithIntl(<GameCard game={GTA} />);

    const names = screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"));

    expect(names).toEqual(["Steam: dónde tenés Grand Theft Auto V", "Por qué dejaste Grand Theft Auto V"]);
  });

  it("la tarjeta en modo selección también lo muestra", () => {
    renderWithIntl(<GameCard game={GTA} selection={{ selected: false, onToggle: vi.fn() }} />);

    const select = screen.getByRole("button", { name: "Seleccionar Grand Theft Auto V" });

    expect(within(select).queryByRole("button", { name: /^Por qué dejaste/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Por qué dejaste Grand Theft Auto V" })).toBeInTheDocument();
  });

  it("tocarlo no navega ni elige la tarjeta", async () => {
    const onToggle = vi.fn();
    renderWithIntl(<GameCard game={GTA} selection={{ selected: false, onToggle }} />);

    await userEvent.click(screen.getByRole("button", { name: "Por qué dejaste Grand Theft Auto V" }));

    expect(onToggle).not.toHaveBeenCalled();
  });
});
