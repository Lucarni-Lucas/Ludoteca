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
  moveStatusAction: vi.fn(),
  setStatusActiveAction: vi.fn(),
  createStatusAction: vi.fn(),
  removeStatusAction: vi.fn(),
}));

vi.mock("@/app/(app)/settings/statuses/actions", () => actions);

const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const REPLAYING: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null };

function renderScreen(statuses: readonly Status[] = STATUSES) {
  return renderWithIntl(<StatusesScreen groups={groupStatuses(statuses)} />);
}

describe("StatusesScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.renameStatusAction.mockResolvedValue({ ok: true, data: "renamed" });
    actions.setStatusActiveAction.mockResolvedValue({ ok: true, data: undefined });
    actions.removeStatusAction.mockResolvedValue({ ok: true, data: undefined });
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
    actions.removeStatusAction.mockResolvedValue({
      ok: false,
      error: { code: "STATUS_IN_USE", message: "Primero pasá estos 2 juegos a otro estado" },
    });
    renderScreen([...STATUSES, REPLAYING]);
    await userEvent.click(screen.getByRole("button", { name: "Borrar Rejugando" }));

    await userEvent.click(within(screen.getByRole("dialog", { name: "Borrar «Rejugando»" })).getByRole("button", { name: "Borrar" }));

    expect(actions.removeStatusAction).toHaveBeenCalledWith("rejugando");
    expect(screen.getByText("Primero pasá estos 2 juegos a otro estado")).toBeInTheDocument();
  });

  it("borrar uno sin juegos pide confirmación y avisa", async () => {
    renderScreen([...STATUSES, REPLAYING]);
    await userEvent.click(screen.getByRole("button", { name: "Borrar Rejugando" }));
    expect(actions.removeStatusAction).not.toHaveBeenCalled();

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Borrar" }));

    expect(screen.getByRole("status")).toHaveTextContent("Estado borrado");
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
