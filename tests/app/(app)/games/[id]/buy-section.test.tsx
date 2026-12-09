// @vitest-environment jsdom
// La sección es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuySection } from "@/app/(app)/games/[id]/buy-section";
import type { PriceSeen } from "@/model/game/price-seen";

import { buildCopy } from "../../../../components/game/game-fixtures";
import { renderWithIntl } from "../../../../i18n/render-with-intl";

const OK = { ok: true as const, data: undefined };

const actions = vi.hoisted(() => ({
  addPriceSeenAction: vi.fn(),
  updatePriceSeenAction: vi.fn(),
  removePriceSeenAction: vi.fn(),
}));

vi.mock("@/app/(app)/games/[id]/buy-actions", () => actions);

const TODAY = "2026-12-09";
const STORES = [
  { id: "steam", name: "Steam", slug: "steam" },
  { id: "microsoft", name: "Microsoft Store", slug: "microsoft-store" },
];

function seen(overrides: Partial<PriceSeen> = {}): PriceSeen {
  return {
    id: "balatro-steam",
    storeId: "steam",
    storeName: "Steam",
    url: "https://store.steampowered.com/app/2379780",
    price: 1000,
    currency: "ARS",
    seenOn: "2026-11-05",
    addedAt: "2026-11-05T12:00:00.000Z",
    ...overrides,
  };
}

function renderSection(pricesSeen: readonly PriceSeen[], copies = [] as ReturnType<typeof buildCopy>[]) {
  return renderWithIntl(<BuySection game={{ id: "balatro", copies, pricesSeen }} stores={STORES} today={TODAY} />);
}

describe("BuySection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.addPriceSeenAction.mockResolvedValue(OK);
    actions.updatePriceSeenAction.mockResolvedValue(OK);
    actions.removePriceSeenAction.mockResolvedValue(OK);
  });

  it("Con precio", () => {
    renderSection([seen()]);

    expect(screen.getByText("Steam · ARS 1000 · Visto el 5 nov")).toBeInTheDocument();
  });

  it("Solo la tienda", () => {
    renderSection([seen({ storeId: "microsoft", storeName: "Microsoft Store", url: null, price: null, currency: null })]);

    expect(screen.getByText("Microsoft Store", { selector: "p" })).toBeInTheDocument();
    expect(screen.queryByText(/Visto el/)).not.toBeInTheDocument();
  });

  it("Precio sin moneda", async () => {
    actions.addPriceSeenAction.mockResolvedValue({
      ok: false,
      error: { code: "PRICE_CURRENCY_MISSING", message: "Elegí la moneda del precio" },
    });
    renderSection([]);
    await userEvent.click(screen.getByRole("button", { name: "Anotar dónde comprarlo" }));
    const dialog = within(screen.getByRole("dialog", { name: "Anotar dónde comprarlo" }));
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: "Tienda" }), "Steam");
    await userEvent.type(dialog.getByRole("textbox", { name: "Precio (opcional)" }), "1000");

    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(dialog.getByText("Elegí la moneda del precio")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("guardar responde «Guardado»", async () => {
    renderSection([]);
    await userEvent.click(screen.getByRole("button", { name: "Anotar dónde comprarlo" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: "Tienda" }), "Microsoft Store");

    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(actions.addPriceSeenAction).toHaveBeenCalledWith("balatro", {
      storeId: "microsoft",
      otherStoreName: "",
      url: "",
      price: "",
      currency: "",
      seenOn: "",
    });
    expect(screen.getByRole("status")).toHaveTextContent("Guardado");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Precio de hace dos meses", () => {
    renderSection([seen({ seenOn: "2026-10-09" })]);

    expect(screen.getByText("Precio de hace 2 meses, puede haber cambiado")).toBeInTheDocument();
  });

  it("Actualizar el precio", async () => {
    renderSection([seen({ seenOn: "2026-10-09" })]);
    await userEvent.click(screen.getByRole("button", { name: "Editar lo anotado en Steam" }));
    const dialog = within(screen.getByRole("dialog", { name: "Editar dónde comprarlo" }));
    const price = dialog.getByRole("textbox", { name: "Precio (opcional)" });

    await userEvent.clear(price);
    await userEvent.type(price, "900");
    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(actions.updatePriceSeenAction).toHaveBeenCalledWith(
      "balatro",
      "balatro-steam",
      expect.objectContaining({ price: "900", currency: "ARS", seenOn: TODAY }),
    );
  });

  it("al editar, una fecha elegida a mano no se pisa", async () => {
    renderSection([seen({ seenOn: "2026-10-09" })]);
    await userEvent.click(screen.getByRole("button", { name: "Editar lo anotado en Steam" }));
    const dialog = within(screen.getByRole("dialog"));
    const date = dialog.getByLabelText("Visto el (opcional)");
    await userEvent.clear(date);
    await userEvent.type(date, "2026-12-01");

    await userEvent.type(dialog.getByRole("textbox", { name: "Precio (opcional)" }), "0");
    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(actions.updatePriceSeenAction).toHaveBeenCalledWith(
      "balatro",
      "balatro-steam",
      expect.objectContaining({ seenOn: "2026-12-01" }),
    );
  });

  it("«Ir a la tienda» abre el link en otra pestaña", () => {
    renderSection([seen()]);

    const link = screen.getByRole("link", { name: "Ir a la tienda: Steam" });

    expect(link).toHaveAttribute("href", "https://store.steampowered.com/app/2379780");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("sin link no ofrece «Ir a la tienda»", () => {
    renderSection([seen({ url: null })]);

    expect(screen.queryByRole("link", { name: /Ir a la tienda/ })).not.toBeInTheDocument();
  });

  it("borrar pide confirmación y responde «Borrado»", async () => {
    renderSection([seen()]);
    await userEvent.click(screen.getByRole("button", { name: "Borrar lo anotado en Steam" }));
    expect(actions.removePriceSeenAction).not.toHaveBeenCalled();

    await userEvent.click(within(screen.getByRole("dialog", { name: "Borrar lo anotado" })).getByRole("button", { name: "Borrar" }));

    expect(actions.removePriceSeenAction).toHaveBeenCalledWith("balatro", "balatro-steam");
    expect(screen.getByRole("status")).toHaveTextContent("Borrado");
  });

  it("un juego con copia propia no muestra la sección", () => {
    const { container } = renderSection([seen()], [buildCopy()]);

    expect(container).toBeEmptyDOMElement();
  });
});
