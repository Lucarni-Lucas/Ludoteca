// @vitest-environment jsdom
// La sección es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DuplicateWarningSection } from "@/app/(app)/games/[id]/duplicate-warning-section";

import { renderWithIntl } from "../../../../i18n/render-with-intl";

const { setDuplicateWarningAction } = vi.hoisted(() => ({
  setDuplicateWarningAction: vi.fn(async (): Promise<{ ok: true; data: undefined }> => ({ ok: true, data: undefined })),
}));

vi.mock("@/app/(app)/games/[id]/duplicate-actions", () => ({ setDuplicateWarningAction }));

describe("DuplicateWarningSection", () => {
  beforeEach(() => {
    setDuplicateWarningAction.mockClear();
  });

  it("arranca prendido en un juego de siempre", () => {
    renderWithIntl(<DuplicateWarningSection gameId="hades" warnDuplicate={undefined} />);

    expect(screen.getByRole("switch", { name: "Avisar si está repetido" })).toBeChecked();
  });

  it("arranca apagado si el usuario lo apagó", () => {
    renderWithIntl(<DuplicateWarningSection gameId="stardew" warnDuplicate={false} />);

    expect(screen.getByRole("switch", { name: "Avisar si está repetido" })).not.toBeChecked();
  });

  it("Volver a prender", async () => {
    renderWithIntl(<DuplicateWarningSection gameId="stardew" warnDuplicate={false} />);

    await userEvent.click(screen.getByRole("switch", { name: "Avisar si está repetido" }));

    expect(setDuplicateWarningAction).toHaveBeenCalledWith("stardew", true);
    expect(screen.getByRole("switch", { name: "Avisar si está repetido" })).toBeChecked();
  });

  it("si no se pudo guardar, vuelve a como estaba y lo dice", async () => {
    setDuplicateWarningAction.mockResolvedValueOnce({
      ok: false,
      error: { code: "X", message: "No pudimos guardar el cambio." },
    } as never);
    renderWithIntl(<DuplicateWarningSection gameId="stardew" warnDuplicate={false} />);

    await userEvent.click(screen.getByRole("switch", { name: "Avisar si está repetido" }));

    expect(screen.getByRole("switch", { name: "Avisar si está repetido" })).not.toBeChecked();
    expect(screen.getByText("No pudimos guardar el cambio.")).toBeInTheDocument();
  });
});
