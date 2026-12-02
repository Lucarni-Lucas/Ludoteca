import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LibraryScreen } from "@/app/(app)/library/library-screen";
import type { LibraryGame } from "@/model/game/library-game";
import { groupStatuses } from "@/model/status/status";

import { buildCopy, buildGame, STATUSES } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

vi.mock("@/app/(app)/library/actions", () => ({ setHiddenAction: vi.fn() }));

function renderScreen(games: readonly LibraryGame[]) {
  renderWithIntl(<LibraryScreen games={games} statusGroups={groupStatuses(STATUSES)} avatarInitial="L" initialSearch="" />);
}

const HADES = buildGame({ id: "hades", title: "Hades", copies: [buildCopy()] });
const SOLITAIRE = buildGame({
  id: "solitaire",
  title: "Microsoft Solitaire Collection",
  hidden: true,
  copies: [buildCopy({ id: "copia-xbox", storeId: "store-xbox", storeName: "Xbox" })],
});

describe("el filtro de tiendas y los juegos ocultos", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/library");
  });

  it("Tienda con todos sus juegos ocultos", async () => {
    const user = userEvent.setup();
    renderScreen([HADES, SOLITAIRE]);
    expect(screen.queryAllByRole("button", { name: /^Xbox/ })).toEqual([]);

    await user.click(within(screen.getAllByRole("group", { name: "Ocultos" })[0]).getByRole("button", { name: "Mostrar ocultos" }));

    expect(screen.getAllByRole("button", { name: "Xbox 1" }).length).toBeGreaterThan(0);
  });

  it("sigue ofreciendo la tienda de los juegos visibles", () => {
    renderScreen([HADES, SOLITAIRE]);

    const steam = screen.getAllByRole("button", { name: "Steam 1" });

    expect(steam.length).toBeGreaterThan(0);
  });
});
