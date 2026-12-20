// @vitest-environment jsdom
// La pantalla es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../setup-dom";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { CheckScreen } from "@/app/(app)/check/check-screen";
import type { LibraryGame } from "@/model/game/library-game";

import { buildCopy, buildGame } from "../../../components/game/game-fixtures";
import { renderWithIntl } from "../../../i18n/render-with-intl";

const CIVILIZATION = buildGame({ id: "civ", title: "Civilization VI", copies: [buildCopy()] });
const GTA = buildGame({ id: "gta", title: "Grand Theft Auto V", alternativeNames: ["GTA V"], copies: [buildCopy()] });
const HADES = buildGame({ id: "hades", title: "Hades", copies: [buildCopy()] });

function renderScreen(games: readonly LibraryGame[] = [CIVILIZATION, GTA, HADES], initialQuery = "", focusSearch = false) {
  return renderWithIntl(
    <CheckScreen games={games} initialQuery={initialQuery} today="2026-12-09" focusSearch={focusSearch} />,
  );
}

describe("CheckScreen", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/check");
    window.localStorage.clear();
  });

  it("Búsqueda corta", async () => {
    renderScreen();

    await userEvent.type(screen.getByRole("searchbox", { name: "Nombre del juego" }), "civ");

    expect(screen.getByRole("heading", { name: "Civilization VI" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Hades" })).not.toBeInTheDocument();
  });

  it("Nombre alternativo", async () => {
    renderScreen();

    await userEvent.type(screen.getByRole("searchbox", { name: "Nombre del juego" }), "GTA V");

    expect(screen.getByRole("heading", { name: "Grand Theft Auto V" })).toBeInTheDocument();
  });

  it("Una sola letra", async () => {
    renderScreen();

    await userEvent.type(screen.getByRole("searchbox", { name: "Nombre del juego" }), "c");

    expect(screen.getByText("Escribí al menos 2 letras del nombre.")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("dice «1 resultado» en singular", () => {
    renderScreen(undefined, "hades");

    expect(screen.getByText("1 resultado en tu biblioteca")).toBeInTheDocument();
  });

  it("dice «2 resultados» en plural", () => {
    const games = [HADES, buildGame({ id: "hades-2", title: "Hades II" })];

    renderScreen(games, "hades");

    expect(screen.getByText("2 resultados en tu biblioteca")).toBeInTheDocument();
  });

  it("arranca con el texto de ?q=", () => {
    renderScreen(undefined, "civ");

    expect(screen.getByRole("searchbox", { name: "Nombre del juego" })).toHaveValue("civ");
    expect(screen.getByRole("heading", { name: "Civilization VI" })).toBeInTheDocument();
  });

  it("sin resultados ofrece agregarlo", () => {
    renderScreen(undefined, "Hades II");

    expect(screen.getByRole("heading", { name: "“Hades II” no está en tu biblioteca" })).toBeInTheDocument();
  });

  it("borrar la búsqueda vacía el buscador", async () => {
    renderScreen(undefined, "civ");

    await userEvent.click(screen.getByRole("button", { name: "Borrar búsqueda" }));

    expect(screen.getByRole("searchbox", { name: "Nombre del juego" })).toHaveValue("");
    expect(screen.getByRole("searchbox", { name: "Nombre del juego" })).toHaveFocus();
  });

  it("Repetir una búsqueda", async () => {
    window.localStorage.setItem("ludoteca.check.recent", JSON.stringify(["Hades"]));
    renderScreen();

    await userEvent.click(screen.getByRole("button", { name: "Hades" }));

    expect(screen.getByRole("searchbox", { name: "Nombre del juego" })).toHaveValue("Hades");
    expect(screen.getByRole("heading", { name: "Hades" })).toBeInTheDocument();
  });

  it("Enter guarda la búsqueda en las recientes", async () => {
    renderScreen();

    await userEvent.type(screen.getByRole("searchbox", { name: "Nombre del juego" }), "civ{Enter}");

    expect(JSON.parse(window.localStorage.getItem("ludoteca.check.recent") ?? "[]")).toEqual(["civ"]);
  });

  it("llegando por la lupa, el cursor queda en el buscador", () => {
    const focusSearch = true;

    renderScreen(undefined, "", focusSearch);

    expect(screen.getByRole("searchbox", { name: "Nombre del juego" })).toHaveFocus();
  });

  it("llegando por la sección, el buscador no toma el foco", () => {
    const focusSearch = false;

    renderScreen(undefined, "", focusSearch);

    expect(screen.getByRole("searchbox", { name: "Nombre del juego" })).not.toHaveFocus();
  });
});
