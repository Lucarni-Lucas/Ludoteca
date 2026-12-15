import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SubscriptionsScreen } from "@/app/(app)/subscriptions/subscriptions-screen";
import type { SubscriptionsScreen as Screen } from "@/model/subscription/screen";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { GAME_PASS, HUMBLE, linkable, screenWith, TODAY, TRACKMANIA, UBISOFT } from "./subscription-fixtures";

const actions = vi.hoisted(() => ({
  addSubscriptionAction: vi.fn(),
  editSubscriptionAction: vi.fn(),
  setSubscriptionPriceAction: vi.fn(),
  endSubscriptionAction: vi.fn(),
  reactivateSubscriptionAction: vi.fn(),
  linkCopiesAction: vi.fn(),
}));

vi.mock("@/app/(app)/subscriptions/actions", () => actions);

const ok = (data: unknown) => ({ ok: true, data });
const ORI = { gameId: "juego-ori", title: "Ori" };

function renderScreen(initial: Screen) {
  renderWithIntl(<SubscriptionsScreen initial={initial} today={TODAY} avatarInitial="L" />);
}

describe("SubscriptionsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Game Pass mensual", () => {
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [] }] }));

    const section = screen.getByRole("region", { name: "Se renuevan solas" });

    expect(within(section).getByRole("article", { name: "Game Pass" })).toHaveTextContent("Cobra el 18 nov");
    expect(within(section).getByText("Mensual")).toBeInTheDocument();
  });

  it("Precio con impuestos", () => {
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [] }] }));

    const price = screen.getByRole("textbox", { name: "Precio de Game Pass en ARS" });

    expect(price).toHaveAccessibleDescription("El precio final que te cobran, con impuestos");
  });

  it("guarda el precio al salir del campo y lo avisa", async () => {
    actions.setSubscriptionPriceAction.mockResolvedValue(ok(screenWith({ renewing: [{ subscription: { ...GAME_PASS, price: 1200 }, games: [] }] })));
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [] }] }));
    const price = screen.getByRole("textbox", { name: "Precio de Game Pass en ARS" });

    await userEvent.clear(price);
    await userEvent.type(price, "1200");
    await userEvent.tab();

    expect(actions.setSubscriptionPriceAction).toHaveBeenCalledWith(GAME_PASS.id, "1200");
    expect(await screen.findByText("Precio guardado")).toBeInTheDocument();
  });

  it("Trackmania por un año", () => {
    const progress = { daysLeft: 70, remaining: 0.19, soon: false };
    renderScreen(screenWith({ prepaid: [{ subscription: TRACKMANIA, games: [], progress }] }));

    const card = screen.getByRole("article", { name: "Trackmania · Club" });

    expect(card).toHaveTextContent("Vence el 14 ene 2027 · faltan 70 días");
    expect(screen.getByRole("region", { name: "No se renuevan" })).toHaveTextContent("No suman al total");
  });

  it("Faltan pocos días", () => {
    const progress = { daysLeft: 5, remaining: 0.17, soon: true };
    renderScreen(screenWith({ prepaid: [{ subscription: UBISOFT, games: [], progress }] }));

    const card = screen.getByRole("article", { name: "Ubisoft+" });

    expect(card).toHaveTextContent("Vence pronto");
    expect(within(card).getByRole("meter", { name: "Tiempo que le queda a Ubisoft+" })).toHaveAttribute("aria-valuenow", "17");
  });

  it("Vincular varias", async () => {
    const forza = linkable("Forza Horizon 5");
    const hiFiRush = linkable("Hi-Fi Rush");
    const after = screenWith({ renewing: [{ subscription: GAME_PASS, games: [{ gameId: forza.gameId, title: forza.gameTitle }, { gameId: hiFiRush.gameId, title: hiFiRush.gameTitle }] }] });
    actions.linkCopiesAction.mockResolvedValue(ok({ linked: 2, screen: after }));
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [] }], linkable: [forza, hiFiRush] }));

    await userEvent.click(screen.getByRole("button", { name: "Vincular juegos" }));
    const dialog = screen.getByRole("dialog", { name: "Vincular juegos a Game Pass" });
    const confirm = within(dialog).getByRole("button", { name: "Vincular" });
    expect(confirm).toBeDisabled();
    expect(within(dialog).getAllByRole("checkbox").every((box) => !(box as HTMLInputElement).checked)).toBe(true);
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "Forza Horizon 5 · Game Pass" }));
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "Hi-Fi Rush · Game Pass" }));
    await userEvent.click(confirm);

    expect(actions.linkCopiesAction).toHaveBeenCalledWith(GAME_PASS.id, [forza.copyId, hiFiRush.copyId]);
    expect(await screen.findByText("Vinculamos 2 juegos a Game Pass")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Game Pass" })).toHaveTextContent("2 juegos: Forza Horizon 5, Hi-Fi Rush");
  });

  it("Nada para vincular", () => {
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [ORI] }, { subscription: HUMBLE, games: [] }] }));

    const gamePass = screen.getByRole("article", { name: "Game Pass" });
    const humble = screen.getByRole("article", { name: "Humble Choice" });

    expect(gamePass).toHaveTextContent("1 juego: Ori");
    expect(gamePass).not.toHaveTextContent("Sin juegos");
    expect(within(gamePass).getByRole("link", { name: "Ori" })).toHaveAttribute("href", "/games/juego-ori");
    expect(within(humble).getByText("Sin juegos. Para vincular uno, agregale una copia de tipo «Suscripción» desde su ficha.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Vincular juegos" })).not.toBeInTheDocument();
  });

  it("Sin juegos, con copias para vincular", () => {
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [] }], linkable: [linkable("Forza Horizon 5")] }));

    const card = screen.getByRole("article", { name: "Game Pass" });

    expect(within(card).getByText("Sin juegos.")).toBeInTheDocument();
    expect(card).not.toHaveTextContent("Para vincular uno");
    expect(within(card).getByRole("button", { name: "Vincular juegos" })).toBeInTheDocument();
  });

  it("con juegos y copias para vincular muestra sus juegos y el botón, sin texto de más", () => {
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [ORI] }], linkable: [linkable("Forza Horizon 5")] }));

    const card = screen.getByRole("article", { name: "Game Pass" });

    expect(card).toHaveTextContent("1 juego: Ori");
    expect(card).not.toHaveTextContent("Sin juegos");
    expect(within(card).getByRole("button", { name: "Vincular juegos" })).toBeInTheDocument();
  });

  it("Cancelar Game Pass", async () => {
    const after = screenWith({ ended: [{ subscription: { ...GAME_PASS, endedOn: "2025-11-05" }, lostGames: 1 }] });
    actions.endSubscriptionAction.mockResolvedValue(ok(after));
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [ORI] }] }));

    await userEvent.click(within(screen.getByRole("article", { name: "Game Pass" })).getByRole("button", { name: "Editar" }));
    await userEvent.click(screen.getByRole("button", { name: "Terminar suscripción" }));
    const confirm = screen.getByRole("dialog", { name: "¿Terminar Game Pass?" });
    expect(confirm).toHaveTextContent("Su juego pasa a «Ya no lo tengo».");
    await userEvent.click(within(confirm).getByRole("button", { name: "Sí, terminarla" }));

    expect(actions.endSubscriptionAction).toHaveBeenCalledWith(GAME_PASS.id);
    const ended = await screen.findByRole("region", { name: "Terminadas" });
    expect(ended).toHaveTextContent("Game Pass · hasta nov 2025");
    expect(ended).toHaveTextContent("1 juego que ya no tenés");
  });

  it("cancelar el diálogo no termina la suscripción", async () => {
    renderScreen(screenWith({ renewing: [{ subscription: GAME_PASS, games: [] }] }));

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    await userEvent.click(screen.getByRole("button", { name: "Terminar suscripción" }));
    await userEvent.click(within(screen.getByRole("dialog", { name: "¿Terminar Game Pass?" })).getByRole("button", { name: "Cancelar" }));

    expect(actions.endSubscriptionAction).not.toHaveBeenCalled();
  });

  it("Volver a Game Pass", async () => {
    actions.reactivateSubscriptionAction.mockResolvedValue(ok(screenWith({ renewing: [{ subscription: GAME_PASS, games: [ORI] }] })));
    renderScreen(screenWith({ ended: [{ subscription: { ...GAME_PASS, endedOn: "2025-11-01" }, lostGames: 1 }] }));

    await userEvent.click(screen.getByRole("button", { name: "Reactivar: Game Pass" }));

    expect(actions.reactivateSubscriptionAction).toHaveBeenCalledWith(GAME_PASS.id, null);
    expect(await screen.findByText("Reactivaste Game Pass")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Game Pass" })).toHaveTextContent("1 juego: Ori");
  });

  it("reactivar una que no se renueva pide hasta cuándo", async () => {
    actions.reactivateSubscriptionAction.mockResolvedValue(ok(screenWith()));
    renderScreen(screenWith({ ended: [{ subscription: { ...UBISOFT, endedOn: "2025-11-22" }, lostGames: 0 }] }));

    await userEvent.click(screen.getByRole("button", { name: "Reactivar: Ubisoft+" }));
    const dialog = screen.getByRole("dialog", { name: "¿Hasta cuándo tenés Ubisoft+?" });
    await userEvent.type(within(dialog).getByLabelText("Vence el"), "2025-12-31");
    await userEvent.click(within(dialog).getByRole("button", { name: "Reactivar" }));

    expect(actions.reactivateSubscriptionAction).toHaveBeenCalledWith(UBISOFT.id, "2025-12-31");
  });

  it("sin suscripciones invita a agregar la primera", () => {
    renderScreen(screenWith());

    const empty = screen.getByText(/Todavía no cargaste ninguna suscripción/);

    expect(empty).toBeInTheDocument();
  });
});
