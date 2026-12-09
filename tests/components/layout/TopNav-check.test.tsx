import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TopNav } from "@/components/layout/TopNav";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("TopNav en «¿Lo tengo?»", () => {
  it("no muestra el buscador del encabezado: la pantalla ya es un buscador", () => {
    renderWithIntl(<TopNav activeSection="check" avatarInitial="L" settingsActive={false} />);

    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });

  it("lo muestra en las demás secciones", () => {
    renderWithIntl(<TopNav activeSection="library" avatarInitial="L" settingsActive={false} />);

    expect(screen.getByRole("searchbox", { name: "Buscar en tu biblioteca" })).toBeInTheDocument();
  });
});
