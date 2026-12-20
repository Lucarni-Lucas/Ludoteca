import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TopNav } from "@/components/layout/TopNav";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("TopNav", () => {
  function renderNav(activeSection: Parameters<typeof TopNav>[0]["activeSection"] = "import", settingsActive = false) {
    renderWithIntl(<TopNav activeSection={activeSection} settingsActive={settingsActive} />);
  }

  it("marca solo la sección actual", () => {
    const activeSection = "import";

    renderNav(activeSection);

    expect(screen.getByRole("link", { name: "Importar" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Mis juegos" })).not.toHaveAttribute("aria-current");
  });

  it("no marca ninguna sección cuando la pantalla no es una de ellas", () => {
    const activeSection = null;

    renderNav(activeSection);

    expect(screen.getByRole("navigation", { name: "Principal" }).querySelector("[aria-current]")).toBeNull();
  });

  it("no muestra la opción Estadísticas", () => {
    const activeSection = "library";

    renderNav(activeSection);

    expect(screen.queryByRole("link", { name: "Estadísticas" })).not.toBeInTheDocument();
  });

  it("muestra «Agregar juego» y el engranaje de Ajustes, sin la inicial", () => {
    const activeSection = "library";

    renderNav(activeSection);

    expect(screen.getByRole("link", { name: "Agregar juego" })).toHaveAttribute("href", "/add");
    expect(screen.getByRole("link", { name: "Ajustes" })).toHaveTextContent("");
  });

  it("el engranaje lleva a Ajustes", () => {
    const activeSection = "library";

    renderNav(activeSection);

    const gear = screen.getByRole("link", { name: "Ajustes" });
    expect(gear).toHaveAttribute("href", "/settings");
    expect(gear).not.toHaveAttribute("aria-current");
  });

  it("el engranaje queda marcado en Ajustes y en Tiendas", () => {
    const activeSection = null;

    renderNav(activeSection, true);

    expect(screen.getByRole("link", { name: "Ajustes" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("navigation", { name: "Principal" }).querySelector("[aria-current]")).toBeNull();
  });

  it("Logo", () => {
    const activeSection = "library";

    renderNav(activeSection);

    const logo = screen.getByRole("link", { name: "Tukiteca, ir a Mis juegos" });
    expect(logo).toHaveAttribute("href", "/library");
    expect(logo).toHaveTextContent("Tukiteca");
    expect(logo.querySelector("svg")).not.toBeNull();
  });

  it("busca en ¿Lo tengo? con un formulario que no necesita JavaScript", () => {
    const activeSection = "library";

    renderNav(activeSection);

    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/check");
    expect(form).toHaveAttribute("method", "get");
    expect(screen.getByRole("searchbox", { name: "Buscar un juego" })).toHaveAttribute("name", "q");
  });
});
