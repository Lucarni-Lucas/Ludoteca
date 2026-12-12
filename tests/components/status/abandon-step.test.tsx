import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { GameScreen } from "@/app/(app)/games/[id]/game-screen";
import { AbandonForm } from "@/components/status/AbandonForm";
import { DEFAULT_REASONS, type Reason } from "@/model/status/reason";
import { groupStatuses } from "@/model/status/status";
import type { ActionResult } from "@/shared/action-result";

import { buildGame, STATUSES, statusByKey } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

const OK = { ok: true as const, data: undefined };

const actions = vi.hoisted(() => ({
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

vi.mock("@/app/(app)/games/[id]/actions", () => actions);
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

const REASONS: readonly Reason[] = DEFAULT_REASONS.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const GTA = buildGame({ id: "gta", title: "Grand Theft Auto V", status: statusByKey("playing"), manualPlayedMinutes: 840 });

function renderGame(note = vi.fn(async (_gameId: string, _values: unknown): Promise<ActionResult<void>> => OK)) {
  renderWithIntl(
    <GameScreen
      game={GTA}
      statusGroups={groupStatuses(STATUSES)}
      stores={[]}
      openCopyDialog={false}
      abandon={{ reasons: REASONS, note }}
    />,
  );
  return note;
}

async function saveStatus(name: string) {
  await userEvent.click(screen.getByRole("button", { name: "Cambiar estado" }));
  const dialog = within(screen.getByRole("dialog", { name: "Cambiar estado" }));
  await userEvent.click(dialog.getByRole("button", { name: new RegExp(`^${name}`) }));
  await userEvent.click(dialog.getByRole("button", { name: `Guardar como «${name}»` }));
}

describe("el paso «¿Por qué lo dejás?»", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.values(actions).forEach((action) => action.mockResolvedValue(OK));
  });

  it("Abandonar con motivo", async () => {
    const note = renderGame();
    await saveStatus("Abandonado");
    const dialog = within(screen.getByRole("dialog", { name: "¿Por qué lo dejás?" }));
    expect(dialog.getByText("Guardamos «Abandonado».")).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Me aburrió" }));
    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(actions.changeStatusAction).toHaveBeenCalledWith("gta", "abandoned");
    expect(note).toHaveBeenCalledWith("gta", { reasonIds: ["bored"], note: "" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Saltear", async () => {
    const note = renderGame();
    await saveStatus("Abandonado");

    await userEvent.click(within(screen.getByRole("dialog", { name: "¿Por qué lo dejás?" })).getByRole("button", { name: "Saltear" }));

    expect(actions.changeStatusAction).toHaveBeenCalledWith("gta", "abandoned");
    expect(note).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each(["En pausa", "Lo probé"])("Otros estados: «%s» se guarda y la ventana se cierra", async (name) => {
    const note = renderGame();

    await saveStatus(name);

    expect(actions.changeStatusAction).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(note).not.toHaveBeenCalled();
  });

  it("un error al guardar el motivo queda en la ventana", async () => {
    renderGame(vi.fn(async () => ({ ok: false as const, error: { code: "NOT_ABANDONED", message: "Este juego ya no está en «Abandonado»." } })));
    await saveStatus("Abandonado");
    const dialog = within(screen.getByRole("dialog", { name: "¿Por qué lo dejás?" }));

    await userEvent.type(dialog.getByRole("textbox", { name: "Nota" }), "Largo");
    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(dialog.getByText("Este juego ya no está en «Abandonado».")).toBeInTheDocument();
  });
});

describe("AbandonForm", () => {
  function renderForm() {
    const handlers = { onSave: vi.fn(), onSkip: vi.fn() };
    renderWithIntl(<AbandonForm statusName="Abandonado" reasons={REASONS} pending={false} errorMessage={null} {...handlers} />);
    return handlers;
  }

  it("«Guardar» está deshabilitado sin motivo ni nota", async () => {
    renderForm();

    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox", { name: "Nota" }), "   ");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("los motivos se eligen de a varios con aria-pressed", async () => {
    const handlers = renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Me aburrió" }));
    await userEvent.click(screen.getByRole("button", { name: "Muy difícil" }));
    await userEvent.click(screen.getByRole("button", { name: "Me aburrió" }));
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByRole("button", { name: "Me aburrió" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Muy difícil" })).toHaveAttribute("aria-pressed", "true");
    expect(handlers.onSave).toHaveBeenCalledWith({ reasonIds: ["too_hard"], note: "" });
  });

  it("con solo una nota se puede guardar", async () => {
    const handlers = renderForm();

    await userEvent.type(screen.getByRole("textbox", { name: "Nota" }), "Lo retomo en vacaciones");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(handlers.onSave).toHaveBeenCalledWith({ reasonIds: [], note: "Lo retomo en vacaciones" });
  });
});
