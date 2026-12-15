import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SubscriptionDialog } from "@/components/subscription/SubscriptionDialog";
import type { Subscription } from "@/model/subscription/subscription";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { GAME_PASS, TODAY, UBISOFT } from "./subscription-fixtures";

function renderDialog(subscription: Subscription | null = null, errorMessage: string | null = null) {
  const props = { onAdd: vi.fn(), onEdit: vi.fn(), onEnd: vi.fn(), onOpenChange: vi.fn() };
  renderWithIntl(
    <SubscriptionDialog open subscription={subscription} today={TODAY} pending={false} errorMessage={errorMessage} {...props} />,
  );
  return props;
}

describe("SubscriptionDialog", () => {
  it("pregunta si se renueva sin ninguna respuesta marcada", () => {
    renderDialog();

    const answers = [screen.getByRole("button", { name: "Sí, todos los meses o cada tanto" }), screen.getByRole("button", { name: "No, la pagué una vez" })];

    answers.forEach((answer) => expect(answer).toHaveAttribute("aria-pressed", "false"));
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("agrega una que se renueva, con la moneda del mismo selector que «Dónde comprarlo»", async () => {
    const props = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Sí, todos los meses o cada tanto" }));
    await userEvent.type(screen.getByLabelText("Nombre"), "Game Pass");
    await userEvent.type(screen.getByLabelText("Precio (opcional)"), "1000");
    await userEvent.click(screen.getByRole("button", { name: "Elegí la moneda", description: "Moneda" }));
    await userEvent.click(screen.getByRole("button", { name: /^ARS/ }));
    await userEvent.type(screen.getByLabelText("Próximo cobro"), "2025-11-18");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(props.onAdd).toHaveBeenCalledWith({
      kind: "renewing",
      name: "Game Pass",
      price: "1000",
      currency: "ARS",
      periodMonths: "1",
      nextChargeOn: "2025-11-18",
    });
  });

  it("Precio con impuestos", async () => {
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Sí, todos los meses o cada tanto" }));

    expect(screen.getByLabelText("Precio (opcional)")).toHaveAccessibleDescription("El precio final que te cobran, con impuestos");
  });

  it("agrega una que no se renueva con desde y vencimiento", async () => {
    const props = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "No, la pagué una vez" }));
    await userEvent.type(screen.getByLabelText("Nombre"), "Trackmania · Club");
    await userEvent.type(screen.getByLabelText("Vence el"), "2027-01-14");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(props.onAdd).toHaveBeenCalledWith({
      kind: "prepaid",
      name: "Trackmania · Club",
      description: "",
      startedOn: TODAY,
      expiresOn: "2027-01-14",
    });
  });

  it("al editar no pregunta la clase ni tiene precio, y ofrece terminar", async () => {
    const props = renderDialog(GAME_PASS);

    const dialog = screen.getByRole("dialog", { name: "Editar Game Pass" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Terminar suscripción" }));

    expect(within(dialog).queryByText("¿Se renueva sola?")).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Precio (opcional)")).not.toBeInTheDocument();
    expect(props.onEnd).toHaveBeenCalledWith(GAME_PASS);
  });

  it("muestra el error del modelo junto a los campos", () => {
    renderDialog(UBISOFT, "El vencimiento tiene que ser posterior a la fecha desde la que la tenés");

    const dialog = screen.getByRole("dialog");

    expect(dialog).toHaveTextContent("El vencimiento tiene que ser posterior a la fecha desde la que la tenés");
  });
});
