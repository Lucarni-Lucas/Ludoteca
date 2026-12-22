import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DuplicateNotice } from "@/components/library/DuplicateNotice";
import type { DuplicateGame } from "@/model/copy/duplicate";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { buildCopy } from "../game/game-fixtures";

const CIVILIZATION: DuplicateGame = {
  id: "civ",
  title: "Civilization VI",
  copies: [
    buildCopy({ id: "epic", storeName: "Epic Games", kind: "free", acquiredOn: "2020-05-14" }),
    buildCopy({ id: "steam", storeName: "Steam", kind: "purchased", acquiredOn: "2023-08-10" }),
  ],
};
const LIMBO: DuplicateGame = { id: "limbo", title: "Limbo", copies: CIVILIZATION.copies };
const GTA: DuplicateGame = { id: "gta", title: "GTA V", copies: CIVILIZATION.copies };

function noticeOf(
  duplicates: readonly DuplicateGame[],
  { onStop = vi.fn(), errorMessage = null }: Readonly<{ onStop?: () => void; errorMessage?: string | null }> = {},
) {
  return <DuplicateNotice duplicates={duplicates} pending={false} errorMessage={errorMessage} onStop={onStop} />;
}

function renderNotice(duplicates: readonly DuplicateGame[], onStop = vi.fn()) {
  renderWithIntl(noticeOf(duplicates, { onStop }));
  return onStop;
}

describe("DuplicateNotice", () => {
  it("Varios duplicados", () => {
    renderNotice([CIVILIZATION, LIMBO, GTA]);

    const notice = screen.getByRole("region", { name: "Juegos repetidos" });

    expect(within(notice).getByText("3 juegos están dos veces en tu biblioteca")).toBeInTheDocument();
    expect(within(notice).getByRole("button", { name: "Ver cuáles" })).toHaveAttribute("aria-haspopup", "dialog");
    expect(screen.queryByText("Civilization VI")).not.toBeInTheDocument();
  });

  it("con uno solo dice «1 juego está dos veces…»", () => {
    renderNotice([CIVILIZATION]);

    expect(screen.getByText("1 juego está dos veces en tu biblioteca")).toBeInTheDocument();
  });

  it("Ver la lista", async () => {
    renderNotice([CIVILIZATION, LIMBO]);

    await userEvent.click(screen.getByRole("button", { name: "Ver cuáles" }));

    const dialog = within(screen.getByRole("dialog", { name: "Juegos repetidos" }));
    const copies = dialog.getByRole("list", { name: "Copias de Civilization VI" });
    expect(within(copies).getAllByRole("listitem").map((line) => line.textContent)).toEqual([
      "Epic Games · Gratis · may 2020",
      "Steam · Comprado · ago 2023",
    ]);
    expect(dialog.getByRole("link", { name: "Ver el juego Civilization VI" })).toHaveAttribute("href", "/games/civ");
    expect(dialog.getByRole("button", { name: "No avisar más por Civilization VI" })).toBeInTheDocument();
  });

  it("en el celu lo dice corto", () => {
    renderNotice([CIVILIZATION, LIMBO]);

    expect(screen.getByText("2 juegos repetidos")).toBeInTheDocument();
  });

  it("la lista sigue abierta mientras quede alguno, y con uno nuevo después de resolverlos no se abre sola", async () => {
    const { rerender } = renderWithIntl(noticeOf([CIVILIZATION, LIMBO]));
    await userEvent.click(screen.getByRole("button", { name: "Ver cuáles" }));

    rerender(noticeOf([LIMBO]));
    expect(screen.getByRole("dialog", { name: "Juegos repetidos" })).toBeInTheDocument();
    rerender(noticeOf([]));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(noticeOf([GTA]));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Juegos repetidos" })).toBeInTheDocument();
  });

  it("si no se pudo guardar, lo dice en la lista", async () => {
    renderWithIntl(noticeOf([CIVILIZATION], { errorMessage: "No pudimos guardar." }));

    await userEvent.click(screen.getByRole("button", { name: "Ver cuáles" }));

    expect(within(screen.getByRole("dialog")).getByText("No pudimos guardar.")).toBeInTheDocument();
  });

  it("Sin duplicados", () => {
    renderNotice([]);

    expect(screen.queryByRole("region", { name: "Juegos repetidos" })).not.toBeInTheDocument();
  });

  it("«No avisar más» pide apagar el aviso de ese juego", async () => {
    const onStop = renderNotice([CIVILIZATION, LIMBO, GTA]);
    await userEvent.click(screen.getByRole("button", { name: "Ver cuáles" }));

    await userEvent.click(screen.getByRole("button", { name: "No avisar más por Civilization VI" }));

    expect(onStop).toHaveBeenCalledWith([CIVILIZATION]);
  });

  it("«No avisar por ninguno» pide apagar todos", async () => {
    const onStop = renderNotice([CIVILIZATION, LIMBO, GTA]);
    await userEvent.click(screen.getByRole("button", { name: "Ver cuáles" }));

    await userEvent.click(screen.getByRole("button", { name: "No avisar por ninguno" }));

    expect(onStop).toHaveBeenCalledWith([CIVILIZATION, LIMBO, GTA]);
  });

});
