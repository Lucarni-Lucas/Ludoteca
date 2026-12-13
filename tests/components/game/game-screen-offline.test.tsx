import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { BuySection } from "@/app/(app)/games/[id]/buy-section";
import { DuplicateWarningSection } from "@/app/(app)/games/[id]/duplicate-warning-section";
import { GameScreen } from "@/app/(app)/games/[id]/game-screen";
import { JournalSection } from "@/app/(app)/games/[id]/journal-section";
import { ReviewSection } from "@/app/(app)/games/[id]/review-section";
import { TagsSection } from "@/app/(app)/games/[id]/tags-section";
import { ConnectivityProvider } from "@/hooks/use-connectivity";
import type { ConnectivityMode } from "@/model/device/offline-screen";
import { groupStatuses } from "@/model/status/status";

import { logEntry, TODAY } from "../journal/journal-fixtures";
import { buildCopy, buildGame, STATUSES, statusByKey } from "./game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

const OK = { ok: true as const, data: undefined };

vi.mock("@/app/(app)/games/[id]/actions", () =>
  Object.fromEntries(
    [
      "changeStatusAction",
      "setScoreAction",
      "setPlayedHoursAction",
      "addCopyAction",
      "markCopyLostAction",
      "recoverCopyAction",
      "removeCopyAction",
      "updateCorrectionsAction",
      "refreshFromIgdbAction",
      "linkToIgdbAction",
      "setGameHiddenAction",
      "addJournalEntryAction",
      "updateJournalEntryAction",
      "removeJournalEntryAction",
      "noteAbandonAction",
      "saveReviewAction",
      "addTagAction",
      "removeTagAction",
      "removeFromLibraryAction",
    ].map((name) => [name, vi.fn(async () => OK)]),
  ),
);
vi.mock("@/app/(app)/games/[id]/buy-actions", () => ({
  addPriceSeenAction: vi.fn(async () => OK),
  updatePriceSeenAction: vi.fn(async () => OK),
  removePriceSeenAction: vi.fn(async () => OK),
}));
vi.mock("@/app/(app)/games/[id]/duplicate-actions", () => ({ setDuplicateWarningAction: vi.fn(async () => OK) }));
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

const STORES = [{ id: "steam", name: "Steam", slug: "steam" }];
const HADES = buildGame({
  id: "hades",
  title: "Hades",
  status: statusByKey("playing"),
  score: 9,
  copies: [buildCopy({ id: "copia-hades" })],
  tags: ["roguelike"],
  review: "Cada muerte suma algo.",
  pricesSeen: [
    {
      id: "precio",
      storeId: "steam",
      storeName: "Steam",
      price: 10,
      currency: "USD",
      url: null,
      seenOn: "2026-12-01",
      addedAt: "2026-12-01T12:00:00.000Z",
    },
  ],
});

function withMode(mode: ConnectivityMode, ui: ReactNode) {
  return (
    <ConnectivityProvider savedAt={null} mode={mode}>
      {ui}
    </ConnectivityProvider>
  );
}

function renderHades(mode: ConnectivityMode) {
  renderWithIntl(
    withMode(
      mode,
      <GameScreen
        game={HADES}
        statusGroups={groupStatuses(STATUSES)}
        stores={STORES}
        openCopyDialog={false}
        buy={<BuySection game={HADES} stores={STORES} today={TODAY} />}
        duplicateWarning={<DuplicateWarningSection gameId={HADES.id} warnDuplicate />}
        journal={<JournalSection gameId={HADES.id} entries={[logEntry()]} today={TODAY} />}
        tags={<TagsSection gameId={HADES.id} tags={HADES.tags ?? []} usedTags={["roguelike"]} />}
        review={<ReviewSection gameId={HADES.id} review={HADES.review ?? null} />}
      />,
    ),
  );
}

const SAVING_BUTTONS = [
  "Cambiar estado",
  "Ya no lo tengo",
  "Agregar otra copia",
  "Anotar en el diario",
  "Guardar reseña",
  "Quitar puntaje",
  "Ocultar",
  "Quitar de la biblioteca",
];

describe("GameScreen sin conexión", () => {
  it("Cambiar estado sin conexión", () => {
    renderHades("offline");

    expect(screen.getByRole("button", { name: "Cambiar estado" })).toBeDisabled();
  });

  it.each(SAVING_BUTTONS)("deshabilita «%s»", (name) => {
    renderHades("offline");

    expect(screen.getByRole("button", { name })).toBeDisabled();
  });

  it("deshabilita todos los «Editar» y el cambio de horas jugadas", () => {
    renderHades("offline");

    const edits = screen.getAllByRole("button", { name: /(^Editar)|horas/ });
    expect(edits.length).toBeGreaterThan(0);
    edits.forEach((button) => expect(button).toBeDisabled());
  });

  it("deshabilita «Avisar si está repetido», las etiquetas y el puntaje", () => {
    renderHades("offline");

    expect(screen.getByRole("switch")).toBeDisabled();
    expect(screen.getByRole("button", { name: /Sacar la etiqueta roguelike|roguelike/ })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Puntaje" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Tu reseña" })).toHaveAttribute("readonly");
  });

  it("en una página lenta «Cambiar estado» sigue deshabilitado", () => {
    renderHades("slow");

    expect(screen.getByRole("button", { name: "Cambiar estado" })).toBeDisabled();
  });

  it("con conexión todo vuelve a habilitarse", async () => {
    renderHades("online");

    expect(screen.getByRole("button", { name: "Cambiar estado" })).toBeEnabled();
    SAVING_BUTTONS.filter((name) => name !== "Guardar reseña").forEach((name) =>
      expect(screen.getByRole("button", { name })).toBeEnabled(),
    );
    expect(screen.getByRole("switch")).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Cambiar estado" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
