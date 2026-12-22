import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StatusFilters } from "@/components/library/StatusFilters";
import type { StatusSelection } from "@/model/game/status-selection";
import { countLibraryOptions } from "@/model/game/summary";
import type { Status, StatusGroupView } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { buildGame } from "../game/game-fixtures";
import { installPopover } from "../ui/popover-polyfill";

const CHIP_WIDTH = 100;
const ROW_WIDTH = 600;

function status(name: string, group: StatusGroup, position: number): Status {
  return { id: name, name, group, color: "coral", position, active: true, systemKey: null };
}

function statusesOf(group: StatusGroup, prefix: string, count: number): StatusGroupView {
  return { group, statuses: Array.from({ length: count }, (_, index) => status(`${prefix} ${index + 1}`, group, index)) };
}

const GROUPS = [statusesOf("in_progress", "Curso", 8), statusesOf("dropped", "Motivo", 8)];
const COUNTS = countLibraryOptions(
  GROUPS.flatMap(({ statuses }) => statuses).map((own) => buildGame({ id: own.id, status: own })),
  "exclude",
);

function Harness({ initial }: Readonly<{ initial: StatusSelection }>) {
  const [selection, setSelection] = useState(initial);
  return <StatusFilters groups={GROUPS} selection={selection} counts={COUNTS} onChange={setSelection} />;
}

/** jsdom no mide nada: cada cosa del renglón mide lo mismo, y el renglón, 600 px. */
function stubWidths(): void {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(ROW_WIDTH);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, CHIP_WIDTH, 0));
}

function row(group: string) {
  return within(screen.getByRole("group", { name: `Estados de «${group}»` }));
}

describe("el renglón de estados", () => {
  beforeEach(installPopover);
  beforeEach(stubWidths);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("si un elegido no entra, «Más estados» se ve marcado y en su menú aparece elegido", async () => {
    const user = userEvent.setup();
    const chosen = ["Motivo 1", "Motivo 2", "Motivo 3", "Motivo 4", "Motivo 5"];
    renderWithIntl(<Harness initial={{ statusIds: chosen, groups: [], openGroup: "dropped" }} />);
    const more = row("Dejado").getByRole("button", { name: /^Más estados/ });

    await user.click(more);

    const menu = within(screen.getByRole("dialog", { name: "Más estados de «Dejado»" }));
    expect(more).toHaveAccessibleName("Más estados 5, 2 elegidos");
    expect(more).toHaveAttribute("data-active", "true");
    expect(menu.getAllByRole("button", { pressed: true }).map((option) => option.textContent)).toEqual([
      "Motivo 4 1",
      "Motivo 5 1",
    ]);
  });

  it("si todos los elegidos entran, «Más estados» no se ve marcado", () => {
    const selection: StatusSelection = { statusIds: ["Motivo 8"], groups: [], openGroup: "dropped" };

    renderWithIntl(<Harness initial={selection} />);

    const more = row("Dejado").getByRole("button", { name: "Más estados 5" });
    expect(more).not.toHaveAttribute("data-active");
    expect(row("Dejado").getByRole("button", { name: "Motivo 8 1" })).toBeVisible();
  });

  it("Sacar uno de «y N más»", async () => {
    const user = userEvent.setup();
    const chosen = ["Motivo 1", "Motivo 2", "Motivo 3", "Motivo 4"];
    renderWithIntl(<Harness initial={{ statusIds: chosen, groups: [], openGroup: "in_progress" }} />);
    await user.click(row("En curso").getByRole("button", { name: "y 4 más" }));
    const menu = within(screen.getByRole("dialog", { name: "Otros estados elegidos" }));

    await user.click(menu.getByRole("button", { name: "Quitar el filtro Motivo 2" }));

    expect(menu.getAllByRole("button").map((option) => option.textContent)).toEqual(["Motivo 1", "Motivo 3", "Motivo 4"]);
    expect(menu.getByRole("button", { name: "Quitar el filtro Motivo 3" })).toHaveFocus();
  });

  it("al sacar el último de «y N más» se cierra, y el foco queda en el renglón", async () => {
    const user = userEvent.setup();
    renderWithIntl(<Harness initial={{ statusIds: ["Motivo 1", "Motivo 2"], groups: [], openGroup: "in_progress" }} />);
    await user.click(row("En curso").getByRole("button", { name: "y 2 más" }));
    await user.click(screen.getByRole("button", { name: "Quitar el filtro Motivo 1" }));

    await user.click(screen.getByRole("button", { name: "Quitar el filtro Motivo 2" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("También")).not.toBeInTheDocument();
    expect(row("En curso").getByRole("button", { name: /^Todo «En curso»/ })).toHaveFocus();
  });
});
