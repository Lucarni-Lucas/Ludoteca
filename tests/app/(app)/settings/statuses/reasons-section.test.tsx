// @vitest-environment jsdom
// La sección es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReasonsSection } from "@/app/(app)/settings/statuses/reasons-section";
import { DEFAULT_REASONS, type Reason } from "@/model/status/reason";

import { renderWithIntl } from "../../../../i18n/render-with-intl";

const actions = vi.hoisted(() => ({
  addReasonAction: vi.fn(),
  renameReasonAction: vi.fn(),
  removeReasonAction: vi.fn(),
}));

vi.mock("@/app/(app)/settings/statuses/actions", () => actions);

const REASONS: readonly Reason[] = DEFAULT_REASONS.map((value) => ({ ...value, id: value.systemKey ?? "" }));

describe("ReasonsSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.renameReasonAction.mockResolvedValue({ ok: true, data: true });
    actions.removeReasonAction.mockResolvedValue({ ok: true, data: undefined });
  });

  it("agrega y avisa", async () => {
    actions.addReasonAction.mockResolvedValue({ ok: true, data: { id: "nuevo", name: "Spoilers", position: 7, systemKey: null } });
    renderWithIntl(<ReasonsSection reasons={REASONS} />);
    await userEvent.click(screen.getByRole("button", { name: "Agregar motivo" }));
    const dialog = within(screen.getByRole("dialog", { name: "Agregar motivo" }));
    await userEvent.type(dialog.getByRole("textbox", { name: "Motivo" }), "Spoilers");

    await userEvent.click(dialog.getByRole("button", { name: "Agregar" }));

    expect(actions.addReasonAction).toHaveBeenCalledWith("Spoilers");
    expect(screen.getByRole("status")).toHaveTextContent("Agregaste «Spoilers»");
  });

  it("renombra y avisa", async () => {
    renderWithIntl(<ReasonsSection reasons={REASONS} />);
    const input = screen.getByRole("textbox", { name: "Motivo Me falta tiempo" });

    await userEvent.clear(input);
    await userEvent.type(input, "Sin tiempo{Enter}");

    expect(actions.renameReasonAction).toHaveBeenCalledWith("no_time", "Sin tiempo");
    expect(screen.getByRole("status")).toHaveTextContent("Motivo renombrado");
  });

  it("quita y avisa", async () => {
    renderWithIntl(<ReasonsSection reasons={REASONS} />);

    await userEvent.click(screen.getByRole("button", { name: "Quitar motivo Muy difícil" }));

    expect(actions.removeReasonAction).toHaveBeenCalledWith("too_hard");
    expect(screen.getByRole("status")).toHaveTextContent("Quitaste «Muy difícil»");
  });

  it("un nombre repetido queda en la ventana", async () => {
    actions.addReasonAction.mockResolvedValue({
      ok: false,
      error: { code: "REASON_NAME_TAKEN", message: "Ya tenés un motivo con ese nombre" },
    });
    renderWithIntl(<ReasonsSection reasons={REASONS} />);
    await userEvent.click(screen.getByRole("button", { name: "Agregar motivo" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.type(dialog.getByRole("textbox", { name: "Motivo" }), "me aburrio");

    await userEvent.click(dialog.getByRole("button", { name: "Agregar" }));

    expect(dialog.getByText("Ya tenés un motivo con ese nombre")).toBeInTheDocument();
  });
});
