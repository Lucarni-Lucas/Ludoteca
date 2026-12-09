import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CheckNoMatch } from "@/components/check/CheckNoMatch";
import { CheckResult } from "@/components/check/CheckResult";
import { RecentSearches } from "@/components/check/RecentSearches";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { buildCopy, buildGame, statusByKey } from "../game/game-fixtures";

function verdictOf(container: HTMLElement): string | undefined {
  return container.querySelector("article")?.dataset.tone;
}

describe("CheckResult", () => {
  it("Propio", () => {
    const hades = buildGame({ title: "Hades", copies: [buildCopy({ storeName: "Steam" })] });

    const { container } = renderWithIntl(<CheckResult game={hades} />);

    expect(screen.getByText("Ya lo tenés")).toBeInTheDocument();
    expect(verdictOf(container)).toBe("lime");
  });

  it("Prestado por la familia", () => {
    const portal = buildGame({ title: "Portal 2", copies: [buildCopy({ storeName: "Steam", kind: "family" })] });

    const { container } = renderWithIntl(<CheckResult game={portal} />);

    expect(screen.getByText("Prestado por tu familia")).toBeInTheDocument();
    expect(screen.getByText("Es de alguien de tu familia de Steam. Si salís de la familia, lo perdés.")).toBeInTheDocument();
    expect(verdictOf(container)).toBe("amber");
  });

  it("Por suscripción", () => {
    const forza = buildGame({
      title: "Forza Horizon 5",
      copies: [buildCopy({ storeName: "Game Pass", kind: "subscription" })],
    });

    const { container } = renderWithIntl(<CheckResult game={forza} />);

    expect(screen.getByText("Por suscripción")).toBeInTheDocument();
    expect(
      screen.getByText("Lo jugás con Game Pass, pero no es tuyo: si cancelás la suscripción, lo perdés."),
    ).toBeInTheDocument();
    expect(verdictOf(container)).toBe("amber");
  });

  it("Ya no lo tiene", () => {
    const ori = buildGame({
      title: "Ori and the Will of the Wisps",
      copies: [
        buildCopy({ storeName: "Game Pass", kind: "subscription", lostAt: "2023-06-01", lostReason: "subscription_ended" }),
      ],
    });

    const { container } = renderWithIntl(<CheckResult game={ori} />);

    expect(screen.getByText("Ya no lo tenés", { selector: "span:not([class*=visually])" })).toBeInTheDocument();
    expect(screen.getByText("Lo jugaste con Game Pass. Tu puntaje y tus horas siguen guardados.")).toBeInTheDocument();
    expect(verdictOf(container)).toBe("plain");
  });

  it("En la biblioteca sin copias", () => {
    const frostpunk = buildGame({ title: "Frostpunk", status: statusByKey("wishlist") });

    const { container } = renderWithIntl(<CheckResult game={frostpunk} />);

    expect(screen.getByText("No lo tenés")).toBeInTheDocument();
    expect(screen.getByText("Está en tu biblioteca, en «Quiero jugarlo».")).toBeInTheDocument();
    expect(verdictOf(container)).toBe("plain");
  });

  it("Juego oculto", () => {
    const game = buildGame({ title: "8BitMMO", hidden: true, copies: [buildCopy({ storeName: "Steam" })] });

    renderWithIntl(<CheckResult game={game} />);

    expect(screen.getByText("Ya lo tenés")).toBeInTheDocument();
    expect(screen.getByText("Lo ocultaste")).toBeInTheDocument();
  });

  it("Copias de Civilization VI", () => {
    const civilization = buildGame({
      title: "Civilization VI",
      copies: [
        buildCopy({ id: "vendida", storeName: "GOG", kind: "purchased", lostAt: "2024-01-01", lostReason: "sold" }),
        buildCopy({ id: "epic", storeName: "Epic Games", kind: "free", acquiredOn: "2020-05-14" }),
        buildCopy({ id: "steam", storeName: "Steam", kind: "purchased", acquiredOn: "2023-08-10" }),
      ],
    });

    renderWithIntl(<CheckResult game={civilization} />);

    const lines = within(screen.getByRole("list", { name: "Copias de Civilization VI" })).getAllByRole("listitem");
    expect(lines.map((line) => line.textContent)).toEqual([
      "Epic Games · Gratis · may 2020",
      "Steam · Comprado · ago 2023",
      "GOG · Comprado · Ya no lo tenés",
    ]);
    expect(within(lines[2]).getByText("GOG").className).toMatch(/lostStore/);
  });

  it("una copia sin fecha no muestra el último tramo", () => {
    const game = buildGame({ copies: [buildCopy({ storeName: "Steam", acquiredOn: null })] });

    renderWithIntl(<CheckResult game={game} />);

    expect(screen.getByRole("listitem")).toHaveTextContent(/^Steam · Comprado$/);
  });

  it("una copia Otro con detalle muestra el detalle", () => {
    const celeste = buildGame({
      title: "Celeste",
      copies: [buildCopy({ storeName: "Steam", kind: "other", kindDetail: "Regalo" })],
    });

    renderWithIntl(<CheckResult game={celeste} />);

    expect(screen.getByText("Ya lo tenés")).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent("Steam · Regalo");
  });

  it("el título lleva a la ficha", () => {
    const hades = buildGame({ id: "hades", title: "Hades" });

    renderWithIntl(<CheckResult game={hades} />);

    expect(screen.getByRole("link", { name: "Hades" })).toHaveAttribute("href", "/games/hades");
  });

  it("muestra los textos en inglés", () => {
    const portal = buildGame({ title: "Portal 2", copies: [buildCopy({ storeName: "Steam", kind: "family" })] });

    renderWithIntl(<CheckResult game={portal} />, { locale: "en" });

    expect(screen.getByText("Lent by your family")).toBeInTheDocument();
  });
});

describe("CheckNoMatch", () => {
  it("Sin resultados", () => {
    renderWithIntl(<CheckNoMatch query="Hades II" />);

    expect(screen.getByRole("heading", { name: "“Hades II” no está en tu biblioteca" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agregar a tu biblioteca" })).toHaveAttribute("href", "/add?q=Hades+II");
    expect(screen.getByRole("link", { name: "Ya lo tengo en otro lado" })).toHaveAttribute(
      "href",
      "/add?q=Hades+II&copy=new",
    );
  });
});

describe("RecentSearches", () => {
  it("Repetir una búsqueda", async () => {
    const onPick = vi.fn();
    renderWithIntl(<RecentSearches searches={["Civilization VI", "Frostpunk"]} onPick={onPick} />);

    await userEvent.click(screen.getByRole("button", { name: "Frostpunk" }));

    expect(onPick).toHaveBeenCalledWith("Frostpunk");
  });

  it("no muestra nada sin búsquedas recientes", () => {
    const { container } = renderWithIntl(<RecentSearches searches={[]} onPick={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });
});
