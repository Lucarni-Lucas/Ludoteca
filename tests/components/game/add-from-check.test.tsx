import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AddGameScreen } from "@/app/(app)/add/add-game-screen";
import { ManualGameForm } from "@/components/game/ManualGameForm";
import type { MarkedSearchResult } from "@/model/game/add-game";
import { groupStatuses } from "@/model/status/status";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { STATUSES } from "./game-fixtures";

const { addFromIgdbAction, addManualGameAction, uploadCoverAction } = vi.hoisted(() => ({
  addFromIgdbAction: vi.fn(),
  addManualGameAction: vi.fn(),
  uploadCoverAction: vi.fn(),
}));

vi.mock("@/app/(app)/add/actions", () => ({ addFromIgdbAction, addManualGameAction, uploadCoverAction }));

const GROUPS = groupStatuses(STATUSES);
const STORES = [{ id: "itch", name: "itch.io", slug: "itch-io" }];
const HADES_II: MarkedSearchResult = {
  igdbId: 2,
  baseIgdbId: 2,
  title: "Hades II",
  year: 2025,
  coverUrl: null,
  mark: { kind: "new" },
};

class NoResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

describe("Agregar juego desde «¿Lo tengo?»", () => {
  beforeEach(() => {
    // La barra del puntaje usa Radix Slider, que lo necesita, y jsdom no lo implementa.
    vi.stubGlobal("ResizeObserver", NoResizeObserver);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, data: [HADES_II] }))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("el buscador arranca con el texto de q y busca", async () => {
    renderWithIntl(<AddGameScreen stores={STORES} statusGroups={GROUPS} initialQuery="Hades II" />);

    const input = screen.getByRole("searchbox", { name: "Buscar juego" });

    expect(input).toHaveValue("Hades II");
    expect(await screen.findByText("Hades II", { selector: "p, span, h3, strong" })).toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/igdb/search?q=Hades%20II", expect.anything()));
  });

  it("Ya lo tiene en otro lado", async () => {
    const user = userEvent.setup();
    renderWithIntl(<AddGameScreen stores={STORES} statusGroups={GROUPS} initialQuery="Hades II" startWithCopy />);

    await user.click(await screen.findByRole("button", { name: "Agregar" }));

    const dialog = within(screen.getByRole("dialog", { name: "Agregar «Hades II»" }));
    expect(dialog.getByRole("combobox", { name: "Tienda" })).toHaveDisplayValue("Elegí una tienda");
    expect(dialog.queryByText("Todavía no lo tenés")).not.toBeInTheDocument();
  });

  it("sin pedirlo, el diálogo arranca sin copias", async () => {
    const user = userEvent.setup();
    renderWithIntl(<AddGameScreen stores={STORES} statusGroups={GROUPS} initialQuery="Hades II" />);

    await user.click(await screen.findByRole("button", { name: "Agregar" }));

    expect(within(screen.getByRole("dialog")).getByText("Todavía no lo tenés")).toBeInTheDocument();
  });

  it("«Cargar a mano» lleva el título y la copia", () => {
    renderWithIntl(<AddGameScreen stores={STORES} statusGroups={GROUPS} initialQuery="Hades II" startWithCopy />);

    const link = screen.getByRole("link", { name: "Agregar a mano" });

    expect(link).toHaveAttribute("href", "/add/manual?title=Hades+II&copy=new");
  });

  it("«Cargar a mano» sin nada que llevar va a la pantalla de siempre", () => {
    renderWithIntl(<AddGameScreen stores={STORES} statusGroups={GROUPS} />);

    const link = screen.getByRole("link", { name: "Agregar a mano" });

    expect(link).toHaveAttribute("href", "/add/manual");
  });

  it("el formulario a mano arranca con el título y una copia para completar", () => {
    renderWithIntl(
      <ManualGameForm
        stores={STORES}
        statusGroups={GROUPS}
        pending={false}
        errorMessage={null}
        uploading={false}
        uploadError={null}
        onUploadCover={vi.fn()}
        onSubmit={vi.fn()}
        initialTitle="Hades II"
        startWithCopy
      />,
    );

    const title = screen.getByRole("textbox", { name: "Título" });

    expect(title).toHaveValue("Hades II");
    expect(screen.getByRole("combobox", { name: "Tienda" })).toBeInTheDocument();
  });
});
