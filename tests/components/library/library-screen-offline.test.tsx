import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DuplicateNoticeSection } from "@/app/(app)/library/duplicate-notice-section";
import { LibraryScreen } from "@/app/(app)/library/library-screen";
import { ConnectivityProvider } from "@/hooks/use-connectivity";
import type { DuplicateGame } from "@/model/copy/duplicate";
import type { ConnectivityMode } from "@/model/device/offline-screen";
import { groupStatuses } from "@/model/status/status";

import { buildCopy, buildGame, STATUSES } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

const OK = { ok: true as const, data: undefined };

vi.mock("@/app/(app)/library/actions", () => ({ setHiddenAction: vi.fn(async () => OK) }));
vi.mock("@/app/(app)/library/duplicate-actions", () => ({ stopDuplicateWarningAction: vi.fn(async () => OK) }));

const HADES = buildGame({ id: "hades", title: "Hades", copies: [buildCopy()] });
const CIVILIZATION = buildGame({ id: "civ", title: "Civilization VI" });
const DUPLICATE: DuplicateGame = {
  id: "civ",
  title: "Civilization VI",
  copies: [buildCopy({ id: "epic", storeName: "Epic Games" }), buildCopy({ id: "steam", storeName: "Steam" })],
};

function libraryScreen(mode: ConnectivityMode) {
  return (
    <ConnectivityProvider savedAt={null} mode={mode}>
      <LibraryScreen
        games={[HADES, CIVILIZATION]}
        statusGroups={groupStatuses(STATUSES)}
        initialSearch=""
        notice={<DuplicateNoticeSection duplicates={[DUPLICATE]} />}
      />
    </ConnectivityProvider>
  );
}

describe("LibraryScreen sin conexión", () => {
  it("deshabilita «Seleccionar», que es para ocultar o mostrar en lote", () => {
    window.history.replaceState(null, "", "/library");

    renderWithIntl(libraryScreen("offline"));

    expect(screen.getByRole("button", { name: "Seleccionar" })).toBeDisabled();
  });

  it("si se corta la conexión con juegos elegidos, deshabilita «Ocultar»", async () => {
    window.history.replaceState(null, "", "/library");
    const user = userEvent.setup();
    const { rerender } = renderWithIntl(libraryScreen("online"));
    await user.click(screen.getByRole("button", { name: "Seleccionar" }));
    await user.click(screen.getByRole("button", { name: "Seleccionar Hades" }));

    rerender(libraryScreen("offline"));

    expect(screen.getByRole("button", { name: "Ocultar" })).toBeDisabled();
  });

  it("deshabilita «No avisar más» y «No avisar por ninguno»", async () => {
    window.history.replaceState(null, "", "/library");
    const user = userEvent.setup();
    renderWithIntl(libraryScreen("offline"));

    await user.click(screen.getByRole("button", { name: "Ver cuáles" }));

    expect(screen.getByRole("button", { name: /No avisar más/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "No avisar por ninguno" })).toBeDisabled();
  });

  it("buscar, filtrar y abrir una ficha siguen andando", async () => {
    window.history.replaceState(null, "", "/library");
    const user = userEvent.setup();
    renderWithIntl(libraryScreen("offline"));

    await user.type(screen.getByRole("textbox", { name: "Filtrar por título" }), "civ");

    expect(screen.queryByText("Hades")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Civilization VI/ })).toHaveAttribute("href", "/games/civ");
    expect(screen.getByRole("button", { name: /^Ordenar por/ })).toBeEnabled();
  });

  it("con conexión todo vuelve a habilitarse", async () => {
    window.history.replaceState(null, "", "/library");
    const user = userEvent.setup();
    const { rerender } = renderWithIntl(libraryScreen("offline"));

    rerender(libraryScreen("online"));
    await user.click(screen.getByRole("button", { name: "Ver cuáles" }));

    // Detrás de la lista abierta, la pantalla no está al alcance.
    expect(screen.getByRole("button", { name: "Seleccionar", hidden: true })).toBeEnabled();
    expect(screen.getByRole("button", { name: "No avisar por ninguno" })).toBeEnabled();
  });
});
