import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { GameScreen } from "@/app/(app)/games/[id]/game-screen";
import { StatusFilters } from "@/components/library/StatusFilters";
import { StatusSelect } from "@/components/status/StatusSelect";
import { NO_FILTERS } from "@/model/game/filters";
import { countLibraryOptions } from "@/model/game/summary";
import { filterableStatuses } from "@/model/status/status-edit";
import { groupStatuses, type Status } from "@/model/status/status";

import { buildGame, STATUSES, statusByKey } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

vi.mock("@/app/(app)/games/[id]/actions", () => ({
  changeStatusAction: vi.fn(),
  setScoreAction: vi.fn(),
  setPlayedHoursAction: vi.fn(),
  updateCorrectionsAction: vi.fn(),
  addCopyAction: vi.fn(),
  markCopyLostAction: vi.fn(),
  recoverCopyAction: vi.fn(),
  removeCopyAction: vi.fn(),
  refreshFromIgdbAction: vi.fn(),
  linkToIgdbAction: vi.fn(),
  setGameHiddenAction: vi.fn(),
  removeFromLibraryAction: vi.fn(),
}));
vi.mock("@/app/(app)/add/actions", () => ({ uploadCoverAction: vi.fn() }));

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

const TRIED_OFF: readonly Status[] = STATUSES.map((status) => (status.systemKey === "tried" ? { ...status, active: false } : status));

function renderGame(status: Status) {
  const game = buildGame({ title: status.systemKey === "tried" ? "Hades" : "Celeste", status });
  renderWithIntl(<GameScreen game={game} statusGroups={groupStatuses(TRIED_OFF)} stores={[]} openCopyDialog={false} />);
}

async function openStatusDialog() {
  await userEvent.click(screen.getByRole("button", { name: "Cambiar estado" }));
  return within(screen.getByRole("dialog", { name: "Cambiar estado" }));
}

describe("Desactivar «Lo probé»", () => {
  it("no se ofrece en el diálogo de otro juego", async () => {
    renderGame(statusByKey("backlog"));

    const dialog = await openStatusDialog();

    expect(dialog.queryByRole("button", { name: /^Lo probé/ })).not.toBeInTheDocument();
    expect(dialog.getByRole("button", { name: /^Abandonado/ })).toBeInTheDocument();
  });

  it("Hades lo sigue mostrando como actual", async () => {
    renderGame(TRIED_OFF.find(({ systemKey }) => systemKey === "tried") as Status);

    const dialog = await openStatusDialog();

    expect(dialog.getByRole("button", { name: /^Lo probé/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("el diálogo lleva a «Editar o crear estados»", async () => {
    renderGame(statusByKey("backlog"));

    const dialog = await openStatusDialog();

    expect(dialog.getByRole("link", { name: "Editar o crear estados" })).toHaveAttribute("href", "/settings/statuses");
  });
});

describe("estados desactivados al agregar", () => {
  it("un desactivado no se ofrece", () => {
    renderWithIntl(<StatusSelect groups={groupStatuses(TRIED_OFF)} value="" onChange={vi.fn()} />);

    const options = screen.getAllByRole("option").map((option) => option.textContent);

    expect(options).not.toContain("Lo probé");
    expect(options).toContain("Abandonado");
  });

  it("el Backlog de entrada sigue a la vista aunque esté desactivado", () => {
    const backlogOff = STATUSES.map((status) => (status.systemKey === "backlog" ? { ...status, active: false } : status));

    renderWithIntl(<StatusSelect groups={groupStatuses(backlogOff)} value="" onChange={vi.fn()} />);

    expect(screen.getByRole("combobox")).toHaveDisplayValue("Backlog");
  });
});

describe("Orden en los filtros", () => {
  it("los filtros muestran En curso en el orden elegido", () => {
    const replaying: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 0, systemKey: null };
    const games = [replaying, statusByKey("playing"), statusByKey("paused")].map((status) => buildGame({ id: status.id, status }));
    const groups = filterableStatuses(groupStatuses([...STATUSES, replaying]), games);

    renderWithIntl(
      <StatusFilters
        groups={groups}
        selection={{ statusIds: [], groups: ["in_progress"], openGroup: "in_progress" }}
        counts={countLibraryOptions(games, NO_FILTERS.hidden)}
        onChange={vi.fn()}
      />,
    );

    const labels = screen.getAllByRole("button").map((button) => button.textContent ?? "");
    const inProgress = labels.filter((label) => /^(Rejugando|Jugando|En pausa)/.test(label));
    expect(inProgress.map((label) => label.split(" ").filter((word) => !/^\d+$/.test(word)).join(" "))).toEqual(["Rejugando", "Jugando", "En pausa"]);
  });

  it("un desactivado sin juegos no aparece en los filtros", () => {
    const games = [buildGame({ status: statusByKey("playing") })];
    const groups = filterableStatuses(groupStatuses(TRIED_OFF), games);

    renderWithIntl(
      <StatusFilters
        groups={groups}
        selection={{ statusIds: [], groups: ["dropped"], openGroup: "dropped" }}
        counts={countLibraryOptions(games, NO_FILTERS.hidden)}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("group", { name: "Estados de «Dejado»" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Lo probé/ })).not.toBeInTheDocument();
  });
});
