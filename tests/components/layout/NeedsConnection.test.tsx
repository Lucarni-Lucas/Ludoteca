import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NeedsConnection } from "@/components/layout/NeedsConnection";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("NeedsConnection", () => {
  it("sin conexión dice que la pantalla se actualiza sola cuando vuelva", () => {
    renderWithIntl(<NeedsConnection mode="offline" />);

    expect(screen.getByText("Esta pantalla necesita conexión. Cuando vuelva, se actualiza sola.")).toBeInTheDocument();
  });

  it("si la página fue lenta dice que vuelve a intentar", () => {
    renderWithIntl(<NeedsConnection mode="slow" />);

    expect(screen.getByText("No pudimos cargar esta pantalla. Volvemos a intentar en unos segundos.")).toBeInTheDocument();
  });
});
