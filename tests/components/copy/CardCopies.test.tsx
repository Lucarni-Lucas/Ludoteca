import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { CardCopies } from "@/components/copy/CardCopies";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { copiesNote } from "../game/copies-note";
import { buildCopy } from "../game/game-fixtures";
import { installPopover } from "../ui/popover-polyfill";

describe("el renglón de las copias", () => {
  beforeEach(installPopover);

  it("Copia de suscripción", async () => {
    const gamePass = buildCopy({ storeName: "Game Pass", kind: "subscription" });
    renderWithIntl(<CardCopies title="Forza Horizon 5" copies={[gamePass]} />);

    await userEvent.hover(screen.getByRole("button", { name: "Game Pass: dónde tenés Forza Horizon 5" }));

    expect(screen.getByText("Suscripción")).toBeVisible();
    expect(copiesNote()).toEqual(["Game Pass · Suscripción"]);
  });

  it("Copia de otro tipo", async () => {
    const gift = buildCopy({ kind: "other", kindDetail: "Regalo" });
    renderWithIntl(<CardCopies title="Celeste" copies={[gift]} />);

    await userEvent.click(screen.getByRole("button", { name: "Steam: dónde tenés Celeste" }));

    expect(screen.getByText("Regalo")).toBeVisible();
    expect(copiesNote()).toEqual(["Steam · Regalo"]);
  });

  it("Juego sin copias: lo dice, sin ventanita", () => {
    renderWithIntl(<CardCopies title="Frostpunk" copies={[]} />);

    const text = screen.getByText("Sin copias");

    expect(text).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("cuenta solo las vigentes, y la ventanita también nombra la que ya no tenés", () => {
    const copies = [
      buildCopy({ id: "epic", storeName: "Epic Games", kind: "free" }),
      buildCopy({ id: "steam" }),
      buildCopy({ id: "switch", storeName: "Switch", kind: "physical", lostAt: "2026-01-01", lostReason: "sold" }),
    ];

    renderWithIntl(<CardCopies title="Civilization VI" copies={copies} />);

    expect(screen.getByRole("button", { name: "2 copias: dónde tenés Civilization VI" })).toBeInTheDocument();
    expect(copiesNote()).toEqual(["Epic Games · Gratis", "Steam · Comprado", "Switch · Físico · ya no"]);
  });

  it("si ya no tiene ninguna, lo dice", () => {
    const sold = buildCopy({ kind: "physical", lostAt: "2026-01-01", lostReason: "sold" });

    renderWithIntl(<CardCopies title="Celeste" copies={[sold]} />);

    expect(screen.getByRole("button", { name: "Ya no lo tenés: dónde tenés Celeste" })).toHaveTextContent("Ya no lo tenés");
  });
});
