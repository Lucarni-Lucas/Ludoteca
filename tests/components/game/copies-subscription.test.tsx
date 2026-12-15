import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CopiesSection } from "@/app/(app)/games/[id]/copies-section";
import type { Copy } from "@/model/copy/copy";

import { buildCopy } from "./game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

const actions = vi.hoisted(() => ({
  addCopyAction: vi.fn(),
  markCopyLostAction: vi.fn(),
  recoverCopyAction: vi.fn(),
  removeCopyAction: vi.fn(),
}));

vi.mock("@/app/(app)/games/[id]/actions", () => actions);

const STORES = [
  { id: "steam", name: "Steam", slug: "steam" },
  { id: "game-pass", name: "Game Pass", slug: "game-pass" },
];
const GAME_PASS = { id: "00000000-0000-4000-8000-000000000001", name: "Game Pass" };
const STEAM_HADES = buildCopy({ id: "hades-steam", storeName: "Steam", kind: "purchased", acquiredOn: "2021-11-10" });

function renderSection(copies: readonly Copy[], link = vi.fn(async () => ({ ok: true as const, data: undefined }))) {
  renderWithIntl(
    <CopiesSection gameId="juego" gameTitle="Hades" copies={copies} stores={STORES} openAddDialog={false} subscriptionLink={{ subscriptions: [GAME_PASS], link }} />,
  );
  return link;
}

async function addEpicCopy(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Agregar otra copia" }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Tienda" }), "Steam");
  await user.click(screen.getByRole("button", { name: "Guardar copia" }));
}

describe("CopiesSection con suscripciones", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Vincular una copia", async () => {
    const user = userEvent.setup();
    const forza = buildCopy({ id: "forza-gp", storeName: "Game Pass", kind: "subscription" });
    const link = renderSection([forza]);

    expect(screen.getByText(/Sin vincular a una suscripción/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Vincular la copia de Game Pass a una suscripción" }));
    const dialog = screen.getByRole("dialog", { name: "¿De qué suscripción es esta copia?" });
    expect(within(dialog).getByRole("button", { name: "Guardar" })).toBeDisabled();
    await user.click(within(dialog).getByRole("radio", { name: "Game Pass" }));
    await user.click(within(dialog).getByRole("button", { name: "Guardar" }));

    expect(link).toHaveBeenCalledWith("juego", "forza-gp", GAME_PASS.id);
  });

  it("una copia vinculada dice de qué suscripción es y ofrece cambiarla", () => {
    const forza = buildCopy({ id: "forza-gp", storeName: "Game Pass", kind: "subscription", subscriptionId: GAME_PASS.id });

    renderSection([forza]);

    expect(screen.getByText(/Suscripción: Game Pass/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vincular la copia de Game Pass a una suscripción" })).toHaveTextContent("Cambiar");
  });

  it("Salió del catálogo", async () => {
    const user = userEvent.setup();
    actions.markCopyLostAction.mockResolvedValue({ ok: true, data: undefined });
    const hiFiRush = buildCopy({ id: "hifi-gp", storeName: "Game Pass", kind: "subscription", subscriptionId: GAME_PASS.id });
    renderSection([hiFiRush]);

    await user.click(screen.getByRole("button", { name: "Ya no lo tengo" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Motivo" }), "Salió del catálogo");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Guardar/ }));

    expect(actions.markCopyLostAction).toHaveBeenCalledWith("juego", "hifi-gp", "left_catalog", expect.any(String));
  });

  it("al agregar una copia Suscripción pregunta de cuál es", async () => {
    const user = userEvent.setup();
    actions.addCopyAction.mockResolvedValue({ ok: true, data: { kind: "added" } });
    renderSection([]);

    await user.click(screen.getByRole("button", { name: "Agregar otra copia" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Tienda" }), "Game Pass");
    await user.click(screen.getByRole("button", { name: "Suscripción" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "¿De qué suscripción?" }), "Game Pass");
    await user.click(screen.getByRole("button", { name: "Guardar copia" }));

    expect(actions.addCopyAction).toHaveBeenCalledWith("juego", expect.objectContaining({ kind: "subscription", subscriptionId: GAME_PASS.id }));
  });

  it("Agregar algo que ya tiene", async () => {
    const user = userEvent.setup();
    actions.addCopyAction
      .mockResolvedValueOnce({ ok: true, data: { kind: "needs_confirmation", gameTitle: "Hades", owned: STEAM_HADES } })
      .mockResolvedValueOnce({ ok: true, data: { kind: "added" } });
    renderSection([STEAM_HADES]);

    await addEpicCopy(user);
    const confirm = screen.getByRole("dialog", { name: "Ya lo tenés" });
    expect(confirm).toHaveTextContent("Ya tenés Hades en Steam (comprado, nov 2021). ¿Lo agregás igual?");
    await user.click(within(confirm).getByRole("button", { name: "Sí, agregarla" }));

    expect(actions.addCopyAction).toHaveBeenLastCalledWith("juego", expect.objectContaining({ confirmed: true }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("«Cancelar» no agrega la copia", async () => {
    const user = userEvent.setup();
    actions.addCopyAction.mockResolvedValue({ ok: true, data: { kind: "needs_confirmation", gameTitle: "Hades", owned: STEAM_HADES } });
    renderSection([STEAM_HADES]);

    await addEpicCopy(user);
    await user.click(within(screen.getByRole("dialog", { name: "Ya lo tenés" })).getByRole("button", { name: "Cancelar" }));

    expect(actions.addCopyAction).toHaveBeenCalledTimes(1);
  });

  it("Interruptor apagado", async () => {
    const user = userEvent.setup();
    actions.addCopyAction.mockResolvedValue({ ok: true, data: { kind: "added" } });
    renderSection([STEAM_HADES]);

    await addEpicCopy(user);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByText(/Ya tenés/)).not.toBeInTheDocument();
  });

  it("sin fecha dice solo el tipo", async () => {
    const user = userEvent.setup();
    const undated = { ...STEAM_HADES, acquiredOn: null };
    actions.addCopyAction.mockResolvedValue({ ok: true, data: { kind: "needs_confirmation", gameTitle: "Hades", owned: undated } });
    renderSection([undated]);

    await addEpicCopy(user);

    expect(screen.getByRole("dialog", { name: "Ya lo tenés" })).toHaveTextContent("Ya tenés Hades en Steam (comprado). ¿Lo agregás igual?");
  });
});
