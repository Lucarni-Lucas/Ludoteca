import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { LibraryScreen } from "@/app/(app)/library/library-screen";
import { AddResultAction } from "@/components/game/AddResultAction";
import { useImportText } from "@/components/import/import-text";
import { ReviewNav } from "@/components/import/ReviewNav";
import { ReasonSettings } from "@/components/status/ReasonSettings";
import { StatusNamesProvider, useStatusNames } from "@/components/status/status-names";
import { StatusSettings } from "@/components/status/StatusSettings";
import { HELP } from "@/components/ui/help-texts";
import { HelpTip } from "@/components/ui/HelpTip";
import type { Locale } from "@/model/account/locale";
import { DEFAULT_STATUSES, groupStatuses, type Status } from "@/model/status/status";

import { buildGame } from "../game/game-fixtures";

import { renderHookWithIntl, renderWithIntl } from "../../i18n/render-with-intl";

vi.mock("@/app/(app)/library/actions", () => ({ setHiddenAction: vi.fn() }));

const RENAMES: Readonly<Record<string, string>> = {
  abandoned: "Lo dejé",
  played: "Lo jugué",
  wishlist: "Lo próximo",
  backlog: "Pila",
};

/** Los estados de fábrica, con «Abandonado», «Jugado», «Quiero jugarlo» y «Backlog» renombrados. */
const RENAMED: readonly Status[] = DEFAULT_STATUSES.map((value) => ({
  ...value,
  id: value.systemKey ?? "",
  name: RENAMES[value.systemKey ?? ""] ?? value.name,
}));

function renderNamed(ui: ReactElement, statuses: readonly Status[] = RENAMED, locale: Locale = "es") {
  return renderWithIntl(<StatusNamesProvider statuses={statuses}>{ui}</StatusNamesProvider>, { locale });
}

function popoverText(): string {
  return document.querySelector("[popover]")?.textContent ?? "";
}

const NO_OP = () => undefined;

/** Lo que la revisión de la importación dice del Backlog: la explicación de «Elegí un estado» y la respuesta. */
function ImportTexts() {
  const text = useImportText();
  const backlog = RENAMED.find((status) => status.systemKey === "backlog") as Status;

  return (
    <>
      <p>{text.groupExplanation("status")}</p>
      <p>{text.howLeft(backlog)}</p>
    </>
  );
}

describe("Nombre nuevo en todos lados", () => {
  it("Nombre nuevo en todos lados", () => {
    renderNamed(
      <>
        <StatusSettings
          groups={groupStatuses(RENAMED)}
          onRename={NO_OP}
          onMove={NO_OP}
          onToggleActive={NO_OP}
          onRemove={NO_OP}
          onRestore={NO_OP}
          onAdd={NO_OP}
        />
        <ReasonSettings reasons={[]} onAdd={NO_OP} onRename={NO_OP} onRemove={NO_OP} />
      </>,
    );

    expect(screen.getByText("Lo dejé pide motivo")).toBeInTheDocument();
    expect(screen.getByText("Aparecen cuando pasás un juego a «Lo dejé».")).toBeInTheDocument();
    expect(screen.queryByText(/Abandonado/)).not.toBeInTheDocument();
  });

  it("el resumen de la biblioteca nombra «Quiero jugarlo» como se llama hoy", () => {
    const wishlist = RENAMED.find((status) => status.systemKey === "wishlist") as Status;
    const games = [buildGame({ status: wishlist })];

    renderNamed(<LibraryScreen games={games} statusGroups={groupStatuses(RENAMED)} avatarInitial="L" initialSearch="" />);

    expect(screen.getByText(/ · 1 en «Lo próximo» · 0 que ya no tenés$/)).toBeInTheDocument();
  });

  it("la ayuda de «Sin fin» nombra «Jugado» como se llama hoy", () => {
    const help = HELP.endless;

    renderNamed(<HelpTip help={help} />);

    expect(popoverText()).toContain("cuando lo dejás, queda «Lo jugué».");
  });

  it("agregar marca los juegos de «Quiero jugarlo» con el nombre de hoy", () => {
    const result = { igdbId: 1, baseIgdbId: 1, title: "Hades", year: 2020, coverUrl: null, mark: { kind: "wishlist" as const, gameId: "hades" } };

    renderNamed(<AddResultAction result={result} addedGameId={undefined} pending={false} onAdd={NO_OP} />);

    expect(screen.getByText("En «Lo próximo»")).toBeInTheDocument();
  });

  it("la importación nombra el Backlog como se llama hoy", () => {
    const groups = [{ group: "play" as const, count: 2 }];

    renderNamed(
      <>
        <ReviewNav groups={groups} current="play" upToDate={0} onSelect={NO_OP} />
        <ImportTexts />
      </>,
    );

    expect(screen.getByText("En Pila, sin puntaje y con menos de 1 h")).toBeInTheDocument();
    expect(screen.getByText(/«Ocultar» los suma ocultos, en Pila\.$/)).toBeInTheDocument();
    expect(screen.getByText("Lo tenés en Pila")).toBeInTheDocument();
  });

  it("un estado desactivado también se nombra como se llama hoy", () => {
    const statuses = RENAMED.map((status) => (status.systemKey === "abandoned" ? { ...status, active: false } : status));

    renderNamed(<ReasonSettings reasons={[]} onAdd={NO_OP} onRename={NO_OP} onRemove={NO_OP} />, statuses);

    expect(screen.getByText("Aparecen cuando pasás un juego a «Lo dejé».")).toBeInTheDocument();
  });
});

describe("useStatusNames", () => {
  it.each([
    { name: "en español", locale: "es" as const, expected: { abandoned: "Abandonado", played: "Jugado", wishlist: "Quiero jugarlo" } },
    { name: "en inglés", locale: "en" as const, expected: { abandoned: "Abandoned", played: "Played", wishlist: "Want to play" } },
  ])("sin estados cargados dice el nombre de fábrica $name", ({ locale, expected }) => {
    const useNames = () => useStatusNames();

    const { result } = renderHookWithIntl(useNames, { locale });

    expect(result.current).toMatchObject(expected);
  });

  it("un estado de fábrica sin renombrar se nombra en el idioma elegido", () => {
    const statuses = RENAMED;

    renderNamed(<HelpTip help={HELP.endless} />, statuses.filter((status) => status.systemKey !== "played"), "en");

    expect(popoverText()).toContain("it becomes “Played”.");
  });
});
