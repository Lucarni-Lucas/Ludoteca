import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TopNav } from "@/components/layout/TopNav";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("TopNav en «¿Lo tengo?»", () => {
  it("no muestra el buscador del encabezado: la pantalla ya es un buscador", () => {
    renderWithIntl(<TopNav activeSection="check" settingsActive={false} />);

    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });

  it("Sin lupa en ¿Lo tengo?", () => {
    renderWithIntl(<TopNav activeSection="check" settingsActive={false} />);

    expect(screen.queryByRole("link", { name: "Buscar un juego" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agregar juego" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ajustes" })).toBeInTheDocument();
  });

  it("lo muestra en las demás secciones, con la lupa que lleva al buscador de «¿Lo tengo?»", () => {
    renderWithIntl(<TopNav activeSection="library" settingsActive={false} />);

    expect(screen.getByRole("searchbox", { name: "Buscar un juego" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buscar un juego" })).toHaveAttribute("href", "/check?focus=search");
  });
});
