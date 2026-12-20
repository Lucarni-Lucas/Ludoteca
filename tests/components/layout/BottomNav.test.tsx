import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BottomNav } from "@/components/layout/BottomNav";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("BottomNav", () => {
  it("muestra las cuatro secciones en orden", () => {
    const activeSection = "library";

    renderWithIntl(<BottomNav activeSection={activeSection} />);

    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Mis juegos",
      "¿Lo tengo?",
      "Importar",
      "Suscripciones",
    ]);
  });

  it("marca solo la sección actual", () => {
    const activeSection = "subscriptions";

    renderWithIntl(<BottomNav activeSection={activeSection} />);

    expect(screen.getByRole("link", { name: "Suscripciones" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Importar" })).not.toHaveAttribute("aria-current");
  });

  it("no muestra la opción Estadísticas", () => {
    const activeSection = "library";

    renderWithIntl(<BottomNav activeSection={activeSection} />);

    expect(screen.queryByRole("link", { name: "Estadísticas" })).not.toBeInTheDocument();
  });
});
