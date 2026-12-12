import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ReasonSettings } from "@/components/status/ReasonSettings";
import type { Locale } from "@/model/account/locale";
import { DEFAULT_REASONS, type Reason } from "@/model/status/reason";

import { renderWithIntl } from "../../i18n/render-with-intl";

const REASONS: readonly Reason[] = DEFAULT_REASONS.map((value) => ({ ...value, id: value.systemKey ?? "" }));

function renderSettings(reasons: readonly Reason[] = REASONS, locale: Locale = "es") {
  const handlers = { onAdd: vi.fn(), onRename: vi.fn(), onRemove: vi.fn() };
  const view = renderWithIntl(<ReasonSettings reasons={reasons} {...handlers} />, { locale });
  return { handlers, ...view };
}

describe("ReasonSettings", () => {
  it("muestra los motivos con su título y su explicación", () => {
    renderSettings();

    expect(screen.getByRole("heading", { name: "Motivos para dejar un juego" })).toBeInTheDocument();
    expect(screen.getByText("Aparecen cuando pasás un juego a «Abandonado».")).toBeInTheDocument();
    expect(screen.getAllByRole("textbox").map((input) => (input as HTMLInputElement).value)).toEqual(
      DEFAULT_REASONS.map(({ name }) => name),
    );
  });

  it("agregar abre el alta", async () => {
    const { handlers } = renderSettings();

    await userEvent.click(screen.getByRole("button", { name: "Agregar motivo" }));

    expect(handlers.onAdd).toHaveBeenCalled();
  });

  it("renombra con Enter", async () => {
    const { handlers } = renderSettings();
    const input = screen.getByRole("textbox", { name: "Motivo Me aburrió" });

    await userEvent.clear(input);
    await userEvent.type(input, "Me cansé{Enter}");

    expect(handlers.onRename).toHaveBeenCalledWith(REASONS[0], "Me cansé");
  });

  it("vacío no renombra y vuelve al nombre", async () => {
    const { handlers } = renderSettings();
    const input = screen.getByRole("textbox", { name: "Motivo Me aburrió" });

    await userEvent.clear(input);
    await userEvent.tab();

    expect(handlers.onRename).not.toHaveBeenCalled();
    expect(input).toHaveValue("Me aburrió");
  });

  it("Quitar un motivo usado: se quita con la «×» y deja de aparecer", async () => {
    const tooHard = REASONS[1];
    const { handlers, rerender } = renderSettings();

    await userEvent.click(screen.getByRole("button", { name: "Quitar motivo Muy difícil" }));
    rerender(<ReasonSettings reasons={REASONS.filter(({ id }) => id !== tooHard.id)} {...handlers} />);

    expect(handlers.onRemove).toHaveBeenCalledWith(tooHard);
    expect(screen.queryByRole("textbox", { name: "Motivo Muy difícil" })).not.toBeInTheDocument();
  });

  it("un motivo de fábrica sin renombrar se ve en el idioma elegido", () => {
    renderSettings(REASONS, "en");

    expect(screen.getByRole("textbox", { name: "Reason Got bored" })).toHaveValue("Got bored");
  });
});
