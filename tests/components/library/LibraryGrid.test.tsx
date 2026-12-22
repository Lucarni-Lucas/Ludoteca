import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LibraryEmpty } from "@/components/library/LibraryEmpty";
import { LibraryGrid } from "@/components/library/LibraryGrid";

import { buildGame } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("LibraryGrid", () => {
  it("muestra una tarjeta por juego", () => {
    const games = [buildGame({ id: "a", title: "Hades" }), buildGame({ id: "b", title: "Celeste" })];

    renderWithIntl(<LibraryGrid games={games} />);

    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getByText("Hades")).toBeInTheDocument();
    expect(screen.getByText("Celeste")).toBeInTheDocument();
  });

  it("elegir un juego no vuelve a armar las otras tarjetas", () => {
    const readTitle = vi.fn(() => "Celeste");
    const other = Object.defineProperty(buildGame({ id: "b" }), "title", { get: readTitle });
    const games = [buildGame({ id: "a", title: "Hades" }), other];
    const onToggleSelected = vi.fn();
    const { rerender } = renderWithIntl(
      <LibraryGrid games={games} selectedIds={new Set()} onToggleSelected={onToggleSelected} />,
    );
    readTitle.mockClear();

    rerender(<LibraryGrid games={games} selectedIds={new Set(["a"])} onToggleSelected={onToggleSelected} />);

    expect(screen.getByRole("button", { name: "Seleccionar Hades" })).toHaveAttribute("aria-pressed", "true");
    expect(readTitle).not.toHaveBeenCalled();
  });

  it("si la tarjeta todavía es un link, tocarla la elige y no la abre", () => {
    const onChooseEarly = vi.fn();
    const games = [buildGame({ id: "a", title: "Hades" }), buildGame({ id: "b", title: "Celeste" })];
    renderWithIntl(<LibraryGrid games={games} onChooseEarly={onChooseEarly} />);

    const opened = fireEvent.click(screen.getByText("Celeste"));

    expect(opened).toBe(false);
    expect(onChooseEarly).toHaveBeenCalledExactlyOnceWith("b");
  });

  it("si la tarjeta todavía es un link, tocar entre dos tarjetas no elige ninguna", () => {
    const onChooseEarly = vi.fn();
    renderWithIntl(<LibraryGrid games={[buildGame({ id: "a", title: "Hades" })]} onChooseEarly={onChooseEarly} />);

    fireEvent.click(screen.getByRole("article"));

    expect(onChooseEarly).not.toHaveBeenCalled();
  });
});

describe("LibraryEmpty", () => {
  it("conserva la invitación a agregar el primer juego", () => {
    renderWithIntl(<LibraryEmpty />);

    expect(screen.getByText(/^Agregá tu primer juego/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agregar juego" })).toHaveAttribute("href", "/add");
  });
});
