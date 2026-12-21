import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GameCard } from "@/components/game/GameCard";

import { buildCopy, buildGame, statusByKey } from "./game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

const MINUTES_PER_HOUR = 60;

function playedFor(hours: number) {
  return buildGame({ title: "Hades", copies: [buildCopy({ playtimeMinutes: hours * MINUTES_PER_HOUR })] });
}

describe("los renglones de la tarjeta", () => {
  it("Mil horas", () => {
    const game = playedFor(1024);

    renderWithIntl(<GameCard game={game} />);

    expect(screen.getByText("1.024 h")).toBeInTheDocument();
  });

  it("Mil horas en inglés", () => {
    const game = playedFor(1024);

    renderWithIntl(<GameCard game={game} />, { locale: "en" });

    expect(screen.getByText("1,024 h")).toBeInTheDocument();
  });

  it("con menos de mil horas conserva el decimal", () => {
    const game = playedFor(5.3);

    renderWithIntl(<GameCard game={game} />);

    expect(screen.getByText("5.3 h")).toBeInTheDocument();
  });

  it("un nombre de estado largo queda entero en el title", () => {
    const game = buildGame({ status: { ...statusByKey("backlog"), name: "Para jugar en las vacaciones de invierno" } });

    renderWithIntl(<GameCard game={game} />);

    expect(screen.getByTitle("Para jugar en las vacaciones de invierno")).toBeInTheDocument();
  });

  it("un juego oculto se ve a media luz", () => {
    const { container } = renderWithIntl(<GameCard game={buildGame({ hidden: true })} />);

    const cover = container.querySelector('[data-dimmed="true"]');

    expect(cover).toBeInTheDocument();
  });
});
