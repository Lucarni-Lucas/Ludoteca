import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FamilyPanel } from "@/components/store/FamilyPanel";
import type { FamilySummary } from "@/model/copy/family";

import { renderWithIntl } from "../../i18n/render-with-intl";

const PORTAL: FamilySummary = { games: 1, shownTitles: ["Portal 2"], moreCount: 0 };
const NONE: FamilySummary = { games: 0, shownTitles: [], moreCount: 0 };

function renderPanel(values: Partial<Parameters<typeof FamilyPanel>[0]> = {}) {
  const props = {
    family: PORTAL,
    leftTitles: null,
    pending: false,
    errorMessage: null,
    onLeave: vi.fn(async () => true),
    onUndo: vi.fn(),
    ...values,
  };
  renderWithIntl(<FamilyPanel {...props} />);
  return props;
}

describe("FamilyPanel", () => {
  it("Con juegos prestados", () => {
    renderPanel();

    const panel = screen.getByRole("region", { name: "Familia de Steam" });

    expect(panel).toHaveTextContent("Estás en una familia");
    expect(panel).toHaveTextContent("1 juego compartido que no es tuyo: Portal 2");
  });

  it("Sin juegos prestados", () => {
    renderPanel({ family: NONE });

    const panel = screen.getByRole("region", { name: "Familia de Steam" });

    expect(panel).toHaveTextContent("No tenés juegos de una familia de Steam");
    expect(screen.queryByRole("button", { name: "Salí de la familia" })).not.toBeInTheDocument();
  });

  it("nombra tres juegos y cuenta los demás", () => {
    renderPanel({ family: { games: 5, shownTitles: ["Celeste", "Cuphead", "Inside"], moreCount: 2 } });

    const panel = screen.getByRole("region", { name: "Familia de Steam" });

    expect(panel).toHaveTextContent("5 juegos compartidos que no son tuyos: Celeste, Cuphead, Inside y 2 más");
  });

  it("la confirmación avisa que Steam no deja unirse a otra familia durante un año", async () => {
    renderPanel();

    await userEvent.click(screen.getByRole("button", { name: "Salí de la familia" }));

    const dialog = screen.getByRole("dialog", { name: "¿Saliste de la familia?" });
    expect(dialog).toHaveTextContent("Steam no te deja unirte a otra familia durante un año");
  });

  it("Salida confirmada", async () => {
    const { onLeave } = renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Salí de la familia" }));

    await userEvent.click(screen.getByRole("button", { name: "Salí de la familia" }));

    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("después de salir dice qué pasó y ofrece «Deshacer»", () => {
    renderPanel({ leftTitles: ["Portal 2"] });

    const panel = screen.getByRole("region", { name: "Familia de Steam" });

    expect(panel).toHaveTextContent("Listo: Portal 2 pasó a «Ya no lo tengo». Tu puntaje y tus horas quedan guardados.");
  });

  it("Deshacer", async () => {
    const { onUndo } = renderPanel({ leftTitles: ["Portal 2"] });

    await userEvent.click(screen.getByRole("button", { name: "Deshacer" }));

    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});
