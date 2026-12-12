// @vitest-environment jsdom
// La pantalla es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { StatusesScreen } from "@/app/(app)/settings/statuses/statuses-screen";
import { DEFAULT_STATUSES, groupStatuses, type Status } from "@/model/status/status";

import { renderWithIntl } from "../../../../i18n/render-with-intl";

const actions = vi.hoisted(() => ({
  renameStatusAction: vi.fn(),
  restoreStatusNameAction: vi.fn(),
  moveStatusAction: vi.fn(),
  setStatusActiveAction: vi.fn(),
  createStatusAction: vi.fn(),
  removeStatusAction: vi.fn(),
}));

vi.mock("@/app/(app)/settings/statuses/actions", () => actions);

const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const REPLAYING: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null };

function renderScreen(statuses: readonly Status[] = STATUSES, gameCounts: Readonly<Record<string, number>> = {}) {
  return renderWithIntl(<StatusesScreen groups={groupStatuses(statuses)} gameCounts={gameCounts} />);
}

/** Rejugando con 2 juegos, y «Lo probé» desactivado. */
function renderWithReplayingGames() {
  const statuses = [...STATUSES.map((status) => (status.systemKey === "tried" ? { ...status, active: false } : status)), REPLAYING];
  return renderScreen(statuses, { rejugando: 2 });
}

async function openRemove() {
  await userEvent.click(screen.getByRole("button", { name: "Borrar Rejugando" }));
  return within(screen.getByRole("dialog", { name: "Borrar «Rejugando»" }));
}

describe("StatusesScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.renameStatusAction.mockResolvedValue({ ok: true, data: "renamed" });
    actions.setStatusActiveAction.mockResolvedValue({ ok: true, data: undefined });
    actions.removeStatusAction.mockResolvedValue({ ok: true, data: undefined });
    actions.restoreStatusNameAction.mockResolvedValue({ ok: true, data: "renamed" });
  });

  it("Estado «Rejugando»", async () => {
    actions.createStatusAction.mockResolvedValue({ ok: true, data: REPLAYING });
    const { rerender } = renderScreen();
    await userEvent.click(screen.getByRole("button", { name: "Nuevo estado en «En curso»" }));
    const dialog = within(screen.getByRole("dialog", { name: "Nuevo estado en «En curso»" }));
    await userEvent.type(dialog.getByRole("textbox", { name: "Nombre" }), "Rejugando");

    await userEvent.click(dialog.getByRole("button", { name: "Crear estado" }));
    rerender(<StatusesScreen groups={groupStatuses([...STATUSES, REPLAYING])} />);

    expect(actions.createStatusAction).toHaveBeenCalledWith("in_progress", "Rejugando");
    expect(screen.getByRole("status")).toHaveTextContent("Creaste «Rejugando»");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const rows = within(screen.getByRole("region", { name: "En curso" })).getAllByRole("listitem");
    expect(rows.at(-1)).toHaveTextContent("TUYO");
  });

  it("un nombre repetido queda en la ventana", async () => {
    actions.createStatusAction.mockResolvedValue({
      ok: false,
      error: { code: "STATUS_NAME_TAKEN", message: "Ya tenés un estado con ese nombre" },
    });
    renderScreen();
    await userEvent.click(screen.getByRole("button", { name: "Nuevo estado en «En curso»" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.type(dialog.getByRole("textbox", { name: "Nombre" }), "jugando");

    await userEvent.click(dialog.getByRole("button", { name: "Crear estado" }));

    expect(dialog.getByText("Ya tenés un estado con ese nombre")).toBeInTheDocument();
  });

  it("Estado en uso", async () => {
    renderWithReplayingGames();

    const dialog = await openRemove();

    expect(dialog.getByText("«Rejugando» tiene 2 juegos. Para borrarlo, primero elegí a qué estado los pasás.")).toBeInTheDocument();
    expect(dialog.getByRole("combobox", { name: "Pasarlos a" })).toHaveDisplayValue("Elegí un estado");
    expect(dialog.getByRole("button", { name: "Pasar y borrar" })).toBeDisabled();
    expect(actions.removeStatusAction).not.toHaveBeenCalled();
  });

  it("con un solo juego habla en singular", async () => {
    renderScreen([...STATUSES, REPLAYING], { rejugando: 1 });

    const dialog = await openRemove();

    expect(dialog.getByText("«Rejugando» tiene 1 juego. Para borrarlo, primero elegí a qué estado lo pasás.")).toBeInTheDocument();
    expect(dialog.getByRole("combobox", { name: "Pasarlo a" })).toBeInTheDocument();
  });

  it("el selector ofrece los estados activos agrupados, sin el que se borra", async () => {
    renderWithReplayingGames();

    const dialog = await openRemove();

    const select = dialog.getByRole("combobox", { name: "Pasarlos a" });
    const groups = within(select).getAllByRole("group").map((group) => group.getAttribute("label"));
    const options = within(select).getAllByRole("option").map((option) => option.textContent);
    expect(groups).toEqual(["En curso", "Sin empezar", "Terminado", "Dejado"]);
    expect(options).toEqual(["Elegí un estado", "Jugando", "En pausa", "Quiero jugarlo", "Backlog", "Completado", "Jugado", "Abandonado"]);
    expect(within(select).getByRole("option", { name: "Elegí un estado" })).toBeDisabled();
  });

  it("Pasar y borrar", async () => {
    renderWithReplayingGames();
    const dialog = await openRemove();
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: "Pasarlos a" }), "Jugando");

    await userEvent.click(dialog.getByRole("button", { name: "Pasar y borrar" }));

    expect(actions.removeStatusAction).toHaveBeenCalledWith("rejugando", "playing");
    expect(screen.getByRole("status")).toHaveTextContent("Estado borrado. Sus juegos pasaron a «Jugando»");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Pasar a «Abandonado»: no aparece el formulario de motivos", async () => {
    renderWithReplayingGames();
    const dialog = await openRemove();
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: "Pasarlos a" }), "Abandonado");

    await userEvent.click(dialog.getByRole("button", { name: "Pasar y borrar" }));

    expect(actions.removeStatusAction).toHaveBeenCalledWith("rejugando", "abandoned");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("¿Por qué lo dejás?")).not.toBeInTheDocument();
  });

  it("si entró un juego mientras tanto, el error queda en la ventana", async () => {
    actions.removeStatusAction.mockResolvedValue({
      ok: false,
      error: { code: "STATUS_IN_USE", message: "Este estado tiene 3 juegos: elegí a qué estado pasan" },
    });
    renderWithReplayingGames();
    const dialog = await openRemove();
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: "Pasarlos a" }), "Jugando");

    await userEvent.click(dialog.getByRole("button", { name: "Pasar y borrar" }));

    expect(dialog.getByText("Este estado tiene 3 juegos: elegí a qué estado pasan")).toBeInTheDocument();
  });

  it("Estado sin juegos", async () => {
    renderScreen([...STATUSES, REPLAYING]);
    const dialog = await openRemove();
    expect(actions.removeStatusAction).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Borrar" }));

    expect(actions.removeStatusAction).toHaveBeenCalledWith("rejugando", null);
    expect(screen.getByRole("status")).toHaveTextContent("Estado borrado");
  });

  it("Restaurar «Abandonado» avisa «Nombre restaurado»", async () => {
    renderScreen(STATUSES.map((status) => (status.systemKey === "abandoned" ? { ...status, name: "Lo dejé" } : status)));

    await userEvent.click(screen.getByRole("button", { name: "Restaurar nombre de Lo dejé" }));

    expect(actions.restoreStatusNameAction).toHaveBeenCalledWith("abandoned");
    expect(screen.getByRole("status")).toHaveTextContent("Nombre restaurado");
  });

  it("un nombre repetido al restaurar se ve en la pantalla", async () => {
    actions.restoreStatusNameAction.mockResolvedValue({
      ok: false,
      error: { code: "STATUS_NAME_TAKEN", message: "Ya tenés un estado con ese nombre" },
    });
    renderScreen(STATUSES.map((status) => (status.systemKey === "abandoned" ? { ...status, name: "Lo dejé" } : status)));

    await userEvent.click(screen.getByRole("button", { name: "Restaurar nombre de Lo dejé" }));

    expect(screen.getByText("Ya tenés un estado con ese nombre")).toBeInTheDocument();
  });

  it("renombrar avisa «Estado renombrado»", async () => {
    renderScreen();
    const input = screen.getByRole("textbox", { name: "Nombre de Quiero jugarlo" });

    await userEvent.clear(input);
    await userEvent.type(input, "Lo próximo{Enter}");

    expect(actions.renameStatusAction).toHaveBeenCalledWith("wishlist", "Lo próximo");
    expect(screen.getByRole("status")).toHaveTextContent("Estado renombrado");
  });

  it("desactivar avisa con el nombre", async () => {
    renderScreen();

    await userEvent.click(screen.getByRole("button", { name: "Desactivar Lo probé" }));

    expect(actions.setStatusActiveAction).toHaveBeenCalledWith("tried", false);
    expect(screen.getByRole("status")).toHaveTextContent("«Lo probé» quedó desactivado");
  });
});
