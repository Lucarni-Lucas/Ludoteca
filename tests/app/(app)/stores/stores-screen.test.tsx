// @vitest-environment jsdom
// La pantalla es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../setup-dom";

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { StoresScreen } from "@/app/(app)/stores/stores-screen";

import { steamCard, storesView } from "../../../components/store/store-fixtures";
import { renderWithIntl } from "../../../i18n/render-with-intl";

const actions = vi.hoisted(() => ({
  syncSteamAction: vi.fn(),
  disconnectSteamAction: vi.fn(),
  dismissSyncNoticeAction: vi.fn(),
  leaveFamilyAction: vi.fn(),
  undoLeaveFamilyAction: vi.fn(),
  markMissingLostAction: vi.fn(),
}));

vi.mock("@/app/(app)/stores/actions", () => actions);

const PORTAL_FAMILY = { games: 1, shownTitles: ["Portal 2"], moreCount: 0 };

function renderScreen(initial = storesView()) {
  renderWithIntl(<StoresScreen initial={initial} avatarInitial="L" />);
}

describe("StoresScreen", () => {
  beforeEach(() => {
    Object.values(actions).forEach((action) => action.mockReset());
  });

  it("Sincronizar a pedido", async () => {
    const synced = storesView({}, steamCard({ lastSynced: { kind: "moment" }, notices: { newGames: ["Celeste"], newCopies: [] } }));
    actions.syncSteamAction.mockResolvedValue({
      ok: true,
      data: { result: { kind: "synced", newGames: ["Celeste"], newCopies: [] }, view: synced },
    });
    renderScreen();

    await userEvent.click(screen.getByRole("button", { name: /Sincronizar ahora/ }));

    expect(await screen.findByRole("status")).toHaveTextContent("Sumamos 1 juego nuevo de Steam: Celeste");
    expect(screen.getByRole("article", { name: "Steam" })).toHaveTextContent("hace un momento");
  });

  it("dice «Ya estaba al día» si no se sumó nada", async () => {
    actions.syncSteamAction.mockResolvedValue({ ok: true, data: { result: { kind: "synced", newGames: [], newCopies: [] }, view: storesView() } });
    renderScreen();

    await userEvent.click(screen.getByRole("button", { name: /Sincronizar ahora/ }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Ya estaba al día"));
  });

  it("Steam caído", async () => {
    const failed = storesView({}, steamCard({ failure: "unavailable" }));
    actions.syncSteamAction.mockResolvedValue({ ok: true, data: { result: { kind: "failed", failure: "unavailable" }, view: failed } });
    renderScreen();

    await userEvent.click(screen.getByRole("button", { name: /Sincronizar ahora/ }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("No se pudo sincronizar, probamos de nuevo mañana"));
    expect(screen.getByRole("article", { name: "Steam" })).toHaveTextContent("No se pudo sincronizar, probamos de nuevo mañana");
  });

  it("Desconectar", async () => {
    actions.disconnectSteamAction.mockResolvedValue({ ok: true, data: storesView({}, null) });
    renderScreen();
    await userEvent.click(screen.getByRole("button", { name: "Desconectar" }));

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Desconectar" }));

    expect(await screen.findByText("Desconectamos tu cuenta de Steam. Tus juegos quedan en la biblioteca.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Se sincronizan solas" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Importadas o a mano" })).getByRole("article", { name: "Steam" })).toBeInTheDocument();
  });

  it("cancelar no desconecta", async () => {
    renderScreen();
    await userEvent.click(screen.getByRole("button", { name: "Desconectar" }));

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }));

    expect(actions.disconnectSteamAction).not.toHaveBeenCalled();
  });

  it("Reembolso", async () => {
    const missing = steamCard({ missing: [{ copyId: "00000000-0000-4000-8000-000000000001", title: "Elden Ring" }] });
    actions.markMissingLostAction.mockResolvedValue({ ok: true, data: storesView() });
    renderScreen(storesView({}, missing));
    await userEvent.click(screen.getByRole("button", { name: "Marcar «Ya no lo tengo»" }));

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));

    expect(actions.markMissingLostAction).toHaveBeenCalledWith("00000000-0000-4000-8000-000000000001", "other", "");
    expect(await screen.findByText("Elden Ring pasó a «Ya no lo tengo».")).toBeInTheDocument();
    expect(screen.queryByText("Elden Ring ya no aparece en tu cuenta de Steam")).not.toBeInTheDocument();
  });

  it("Salida confirmada", async () => {
    actions.leaveFamilyAction.mockResolvedValue({ ok: true, data: { exit: { copyIds: ["copy-portal"], titles: ["Portal 2"] }, view: storesView() } });
    renderScreen(storesView({ family: PORTAL_FAMILY }));
    await userEvent.click(screen.getByRole("button", { name: "Salí de la familia" }));

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Salí de la familia" }));

    expect(await screen.findByText(/Listo: Portal 2 pasó a «Ya no lo tengo»/)).toBeInTheDocument();
  });

  it("Deshacer", async () => {
    const inFamily = storesView({ family: PORTAL_FAMILY });
    actions.leaveFamilyAction.mockResolvedValue({ ok: true, data: { exit: { copyIds: ["copy-portal"], titles: ["Portal 2"] }, view: storesView() } });
    actions.undoLeaveFamilyAction.mockResolvedValue({ ok: true, data: inFamily });
    renderScreen(inFamily);
    await userEvent.click(screen.getByRole("button", { name: "Salí de la familia" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Salí de la familia" }));

    await userEvent.click(await screen.findByRole("button", { name: "Deshacer" }));

    expect(actions.undoLeaveFamilyAction).toHaveBeenCalledWith(["copy-portal"]);
    expect(await screen.findByText("Estás en una familia")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Deshicimos la salida de la familia.");
  });
});
