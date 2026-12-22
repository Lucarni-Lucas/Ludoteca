import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LibraryScreen } from "@/app/(app)/library/library-screen";
import type { LibraryGame } from "@/model/game/library-game";
import { groupStatuses } from "@/model/status/status";

import { buildCopy, buildGame, STATUSES, statusByKey } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { installPopover } from "../ui/popover-polyfill";

const { setHiddenAction } = vi.hoisted(() => ({
  setHiddenAction: vi.fn(async (): Promise<{ ok: true; data: undefined }> => ({ ok: true, data: undefined })),
}));

vi.mock("@/app/(app)/library/actions", () => ({ setHiddenAction }));

function renderScreen(games: readonly LibraryGame[]) {
  renderWithIntl(
    <LibraryScreen games={games} statusGroups={groupStatuses(STATUSES)} initialSearch="" />,
  );
}

const hidden = buildGame({ id: "oculto", title: "8BitMMO", hidden: true, addedAt: "2026-02-01T00:00:00.000Z" });
const visible = buildGame({ id: "visible", title: "Hades", copies: [buildCopy()] });

describe("LibraryScreen", () => {
  beforeEach(installPopover);

  beforeEach(() => {
    window.history.replaceState(null, "", "/library");
    setHiddenAction.mockClear();
  });

  it("Cuenta nueva", () => {
    const games: readonly LibraryGame[] = [];

    renderScreen(games);

    expect(screen.getByRole("heading", { name: "Tu cofre está vacío" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agregar juego" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Importar tu biblioteca" })).toBeInTheDocument();
    // Sin estados, filtros, orden ni «Seleccionar».
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("muestra el resumen de la biblioteca", () => {
    const games = [visible];

    renderScreen(games);

    expect(screen.getByText("1 juego en 1 tienda · 0 en «Quiero jugarlo» · 0 que ya no tenés")).toBeInTheDocument();
  });

  it("Resumen", () => {
    const owned = Array.from({ length: 14 }, (_, index) =>
      buildGame({
        id: `propio-${index}`,
        title: `Juego ${index}`,
        copies: [buildCopy({ id: `copia-${index}`, storeId: `tienda-${index % 7}`, storeName: `Tienda ${index % 7}` })],
      }),
    );
    const wished = buildGame({ id: "deseado", title: "Frostpunk", status: statusByKey("wishlist") });
    const sold = buildGame({
      id: "vendido",
      title: "Celeste",
      copies: [buildCopy({ id: "vendida", kind: "physical", lostAt: "2026-01-01", lostReason: "sold" })],
    });

    renderScreen([...owned, wished, sold]);

    expect(screen.getByText("Tu Lilarka")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Mis juegos" })).toBeInTheDocument();
    expect(
      screen.getByText("14 juegos en 7 tiendas · 1 en «Quiero jugarlo» · 1 que ya no tenés"),
    ).toBeInTheDocument();
  });

  it("muestra los juegos, sin los ocultos", () => {
    const games = [visible, hidden];

    renderScreen(games);

    expect(screen.getByText("Hades")).toBeInTheDocument();
    expect(screen.queryByText("8BitMMO")).not.toBeInTheDocument();
  });

  it("Ver los juegos sin interés", async () => {
    const user = userEvent.setup();
    renderScreen([visible, hidden]);

    await user.click(screen.getByRole("button", { name: "Más filtros" }));
    await user.click(screen.getByRole("radio", { name: /^Mostrar ocultos/ }));

    expect(screen.getByText("8BitMMO")).toBeInTheDocument();
    expect(screen.getByText("OCULTO")).toBeInTheDocument();
  });

  it("filtra por título al escribir", async () => {
    const user = userEvent.setup();
    const games = [visible, buildGame({ id: "b", title: "Civilization VI" })];
    renderScreen(games);

    await user.type(screen.getByRole("textbox", { name: "Filtrar por título" }), "civ");

    expect(screen.getByText("Civilization VI")).toBeInTheDocument();
    expect(screen.queryByText("Hades")).not.toBeInTheDocument();
  });

  it("ofrece limpiar cuando ningún juego cumple", async () => {
    const user = userEvent.setup();
    renderScreen([visible]);
    await user.type(screen.getByRole("textbox", { name: "Filtrar por título" }), "zzz");

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    expect(screen.getByText("Hades")).toBeInTheDocument();
  });

  it("Limpiar", async () => {
    const user = userEvent.setup();
    const paused = buildGame({ id: "pausa", title: "Celeste", status: statusByKey("paused"), copies: [buildCopy()] });
    renderScreen([visible, paused]);
    await user.click(screen.getByRole("button", { name: /^En curso/ }));
    await user.click(screen.getByRole("button", { name: /^En pausa/ }));
    await user.click(screen.getByRole("button", { name: "Tienda" }));
    await user.click(screen.getByRole("checkbox", { name: /^Steam/ }));
    expect(screen.queryByText("Hades")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    expect(screen.getByText("Hades")).toBeInTheDocument();
    expect(screen.getByText("Celeste")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  });

  it("Limpiar con los ocultos a la vista", async () => {
    const user = userEvent.setup();
    renderScreen([visible, hidden]);
    await user.click(screen.getByRole("button", { name: "Más filtros" }));
    await user.click(screen.getByRole("radio", { name: /^Mostrar ocultos/ }));
    expect(screen.getByRole("button", { name: "Más filtros · 1" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    expect(screen.queryByText("8BitMMO")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más filtros" })).toBeInTheDocument();
  });

  it("oculta varios juegos desde la selección", async () => {
    const user = userEvent.setup();
    const other = buildGame({ id: "otro", title: "Celeste", status: statusByKey("playing") });
    renderScreen([visible, other]);

    await user.click(screen.getByRole("button", { name: "Seleccionar" }));
    await user.click(screen.getByRole("button", { name: "Seleccionar Hades" }));
    await user.click(screen.getByRole("button", { name: "Seleccionar Celeste" }));
    await user.click(screen.getByRole("button", { name: "Ocultar" }));

    expect(setHiddenAction).toHaveBeenCalledWith(["visible", "otro"], true);
  });

  it("al cancelar la selección, el foco vuelve a «Seleccionar» y no queda nada elegido", async () => {
    const user = userEvent.setup();
    renderScreen([visible]);
    await user.click(screen.getByRole("button", { name: "Seleccionar" }));
    await user.click(screen.getByRole("button", { name: "Seleccionar Hades" }));

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByRole("button", { name: "Seleccionar" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Seleccionar" }));
    expect(screen.getByText("0 seleccionados")).toBeInTheDocument();
  });

  it("desmarca cuando todo lo elegido ya está oculto", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/library?hidden=1");
    renderScreen([visible, hidden]);

    await user.click(screen.getByRole("button", { name: "Seleccionar" }));
    await user.click(screen.getByRole("button", { name: "Seleccionar 8BitMMO" }));
    await user.click(screen.getByRole("button", { name: "Volver a mostrar" }));

    expect(setHiddenAction).toHaveBeenCalledWith(["oculto"], false);
  });
});
