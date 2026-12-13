import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OfflineBanner } from "@/components/layout/OfflineBanner";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("OfflineBanner", () => {
  it("con una copia de hace 2 h dice «Sin conexión · Datos de hace 2 h. Para guardar cambios necesitás conexión.»", () => {
    renderWithIntl(<OfflineBanner mode="offline" age={{ unit: "hours", count: 2 }} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin conexión · Datos de hace 2 h. Para guardar cambios necesitás conexión.",
    );
  });

  it.each([
    [{ unit: "moment" } as const, "Sin conexión · Datos de hace un momento."],
    [{ unit: "minutes", count: 5 } as const, "Sin conexión · Datos de hace 5 min."],
    [{ unit: "days", count: 1 } as const, "Sin conexión · Datos de hace 1 día."],
    [{ unit: "days", count: 3 } as const, "Sin conexión · Datos de hace 3 días."],
  ])("con %j dice «%s»", (age, start) => {
    renderWithIntl(<OfflineBanner mode="offline" age={age} />);

    expect(screen.getByRole("status")).toHaveTextContent(start);
  });

  it("sin copia dice el texto corto", () => {
    renderWithIntl(<OfflineBanner mode="offline" age={null} />);

    expect(screen.getByRole("status")).toHaveTextContent("Sin conexión. Para guardar cambios necesitás conexión.");
  });

  it("si la página fue lenta dice que no pudo cargar los datos nuevos, sin «Sin conexión»", () => {
    renderWithIntl(<OfflineBanner mode="slow" age={{ unit: "hours", count: 2 }} />);

    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent(
      "No pudimos cargar los datos nuevos · Datos de hace 2 h. Volvemos a intentar en unos segundos.",
    );
    expect(banner).not.toHaveTextContent("Sin conexión");
  });

  it("si la página fue lenta y no hay copia dice el texto corto", () => {
    renderWithIntl(<OfflineBanner mode="slow" age={null} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "No pudimos cargar los datos nuevos. Volvemos a intentar en unos segundos.",
    );
  });

  it("en inglés dice desde cuándo son los datos", () => {
    renderWithIntl(<OfflineBanner mode="offline" age={{ unit: "hours", count: 2 }} />, { locale: "en" });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Offline · Data from 2 h ago. You need a connection to save changes.",
    );
  });
});
