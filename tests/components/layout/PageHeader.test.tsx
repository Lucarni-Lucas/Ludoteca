import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "@/components/layout/PageHeader";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("PageHeader", () => {
  it("muestra las acciones que recibe", () => {
    const action = <button type="button">Filtros</button>;

    renderWithIntl(<PageHeader title="Mis juegos" actions={action} />);

    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
  });
});
