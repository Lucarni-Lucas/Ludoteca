import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CardCopies } from "@/components/copy/CardCopies";
import { CopyList } from "@/components/copy/CopyList";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { copiesNote } from "../game/copies-note";
import { buildCopy } from "../game/game-fixtures";

const handlers = { onAdd: vi.fn(), onMarkLost: vi.fn(), onRecover: vi.fn(), onRemove: vi.fn() };

describe("textos de las copias", () => {
  it.each([
    { locale: "es", expected: "Otro · Regalo" },
    { locale: "en", expected: "Other · Regalo" },
  ] as const)("Detalle de una copia ($locale)", ({ locale, expected }) => {
    const gift = buildCopy({ kind: "other", kindDetail: "Regalo" });

    renderWithIntl(<CopyList copies={[gift]} {...handlers} />, { locale });

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it.each([
    { locale: "es", name: "Humble Store: dónde tenés Hades" },
    { locale: "en", name: "Humble Store: where you have Hades" },
  ] as const)("Tienda propia ($locale)", ({ locale, name }) => {
    const own = buildCopy({ storeId: "humble", storeName: "Humble Store" });

    renderWithIntl(<CardCopies title="Hades" copies={[own]} />, { locale });

    expect(screen.getByRole("button", { name })).toHaveTextContent("Humble Store");
  });

  it.each([
    { name: "una copia de la familia dice de quién es en inglés", copy: { kind: "family", familyOwner: "Ana" }, expected: "Family · from Ana" },
    { name: "una copia perdida dice que ya no la tenés en inglés", copy: { kind: "physical", lostAt: "2026-01-01", lostReason: "sold" }, expected: "Physical · no longer" },
  ] as const)("$name", ({ copy, expected }) => {
    const value = buildCopy(copy);

    renderWithIntl(<CopyList copies={[value]} {...handlers} />, { locale: "en" });

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("la tarjeta muestra el tipo en el idioma elegido y la tienda tal cual", () => {
    const subscription = buildCopy({ storeName: "Game Pass", kind: "subscription" });

    renderWithIntl(<CardCopies title="Hades" copies={[subscription]} />, { locale: "en" });

    expect(copiesNote()).toEqual(["Game Pass · Subscription"]);
  });
});
