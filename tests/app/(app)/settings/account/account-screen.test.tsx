// @vitest-environment jsdom
// La pantalla es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountScreen } from "@/app/(app)/settings/account/account-screen";

import { renderWithIntl } from "../../../../i18n/render-with-intl";

const actions = vi.hoisted(() => ({
  signOutAction: vi.fn(),
  chooseLocaleAction: vi.fn(),
  setShowScoreLabelAction: vi.fn(),
}));

vi.mock("@/app/(app)/settings/account/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("«Mostrar etiqueta del puntaje» en Ajustes › Cuenta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.setShowScoreLabelAction.mockResolvedValue({ ok: true, data: undefined });
  });

  it("Usuario nuevo: el interruptor arranca apagado", () => {
    renderWithIntl(<AccountScreen email="lucas@example.com" />);

    expect(screen.getByRole("switch", { name: "Mostrar etiqueta del puntaje" })).not.toBeChecked();
  });

  it("prenderlo lo guarda en la cuenta", async () => {
    renderWithIntl(<AccountScreen email="lucas@example.com" />);

    await userEvent.click(screen.getByRole("switch", { name: "Mostrar etiqueta del puntaje" }));

    expect(actions.setShowScoreLabelAction).toHaveBeenCalledWith(true);
    expect(screen.getByRole("switch", { name: "Mostrar etiqueta del puntaje" })).toBeChecked();
  });

  it("si no se pudo guardar, vuelve a como estaba y lo dice", async () => {
    actions.setShowScoreLabelAction.mockResolvedValue({
      ok: false,
      error: { code: "DATABASE_UNAVAILABLE", message: "No pudimos guardar el cambio. Probá de nuevo." },
    });
    renderWithIntl(<AccountScreen email="lucas@example.com" showScoreLabel />);

    await userEvent.click(screen.getByRole("switch", { name: "Mostrar etiqueta del puntaje" }));

    expect(screen.getByRole("switch", { name: "Mostrar etiqueta del puntaje" })).toBeChecked();
    expect(screen.getByText("No pudimos guardar el cambio. Probá de nuevo.")).toBeInTheDocument();
  });
});
