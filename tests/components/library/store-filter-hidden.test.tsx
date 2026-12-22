import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LibraryScreen } from "@/app/(app)/library/library-screen";
import type { LibraryGame } from "@/model/game/library-game";
import { groupStatuses } from "@/model/status/status";

import { buildCopy, buildGame, STATUSES } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { installPopover } from "../ui/popover-polyfill";

vi.mock("@/app/(app)/library/actions", () => ({ setHiddenAction: vi.fn() }));

function renderScreen(games: readonly LibraryGame[]) {
  renderWithIntl(<LibraryScreen games={games} statusGroups={groupStatuses(STATUSES)} initialSearch="" />);
}

const HADES = buildGame({ id: "hades", title: "Hades", copies: [buildCopy()] });
const SOLITAIRE = buildGame({
  id: "solitaire",
  title: "Microsoft Solitaire Collection",
  hidden: true,
  copies: [buildCopy({ id: "copia-xbox", storeId: "store-xbox", storeName: "Xbox" })],
});

describe("el filtro de tiendas y los juegos ocultos", () => {
  beforeEach(installPopover);

  beforeEach(() => {
    window.history.replaceState(null, "", "/library");
  });

  async function openStores(user: ReturnType<typeof userEvent.setup>): Promise<void> {
    await user.click(screen.getByRole("button", { name: "Tienda" }));
  }

  it("Tienda con todos sus juegos ocultos", async () => {
    const user = userEvent.setup();
    renderScreen([HADES, SOLITAIRE]);
    await openStores(user);
    expect(screen.queryByRole("checkbox", { name: /^Xbox/ })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: "Más filtros" }));
    await user.click(screen.getByRole("radio", { name: /^Mostrar ocultos/ }));
    await openStores(user);

    expect(screen.getByRole("checkbox", { name: "Xbox 1" })).toBeInTheDocument();
  });

  it("sigue ofreciendo la tienda de los juegos visibles", async () => {
    const user = userEvent.setup();
    renderScreen([HADES, SOLITAIRE]);

    await openStores(user);

    expect(screen.getByRole("checkbox", { name: "Steam 1" })).toBeInTheDocument();
  });
});
