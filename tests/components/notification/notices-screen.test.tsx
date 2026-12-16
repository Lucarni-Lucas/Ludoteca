import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NoticesScreen } from "@/app/(app)/settings/notices/notices-screen";
import { DEFAULT_NOTICE_SETTINGS } from "@/model/account/settings";
import type { PushOption } from "@/model/device/push-option";

import { renderWithIntl } from "../../i18n/render-with-intl";

const device = vi.hoisted(() => ({
  state: { option: "off" as PushOption | null, deviceCount: 0, busy: null as string | null },
  activate: vi.fn(),
  deactivate: vi.fn(),
  sendTest: vi.fn(),
}));

const actions = vi.hoisted(() => ({
  saveNoticeDaysAction: vi.fn(),
  saveNoticeToggleAction: vi.fn(),
  savePushDeviceAction: vi.fn(),
  removePushDeviceAction: vi.fn(),
  sendTestNotificationAction: vi.fn(),
}));

vi.mock("@/hooks/use-push-device", () => ({
  usePushDevice: () => ({ ...device.state, activate: device.activate, deactivate: device.deactivate, sendTest: device.sendTest }),
}));
vi.mock("@/app/(app)/settings/notices/actions", () => actions);

function renderScreen({ deviceCount = 0, publicKey = "clave-publica" as string | null } = {}) {
  renderWithIntl(<NoticesScreen settings={DEFAULT_NOTICE_SETTINGS} publicKey={publicKey} deviceCount={deviceCount} />);
}

function deviceSection() {
  return screen.getByRole("region", { name: "Este dispositivo" });
}

describe("NoticesScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    device.state = { option: "off", deviceCount: 0, busy: null };
  });

  it("Ningún dispositivo", () => {
    renderScreen();

    const notice = screen.getByText("Todavía no activaste los avisos en ningún dispositivo: no te va a llegar ninguno");

    expect(notice).toHaveAttribute("role", "status");
  });

  it("con un dispositivo no dice que falta activarlos", () => {
    device.state = { option: "on", deviceCount: 1, busy: null };

    renderScreen({ deviceCount: 1 });

    expect(screen.queryByText(/ningún dispositivo/)).not.toBeInTheDocument();
  });

  it("Activar en el celu", async () => {
    device.activate.mockResolvedValue({ kind: "activated" });
    renderScreen();

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Recibir avisos en este dispositivo" }));

    expect(device.activate).toHaveBeenCalled();
    expect(await screen.findByText("Listo: este dispositivo va a recibir los avisos")).toBeInTheDocument();
  });

  it("iPhone sin instalar", () => {
    device.state = { option: "iosInstall", deviceCount: 0, busy: null };

    renderScreen();

    expect(deviceSection()).toHaveTextContent("En iPhone, las notificaciones solo funcionan con la app instalada.");
    expect(within(deviceSection()).getByRole("link", { name: "Instalar la app" })).toHaveAttribute("href", "/settings/account");
  });

  it("Permiso negado", () => {
    device.state = { option: "denied", deviceCount: 0, busy: null };

    renderScreen();

    expect(deviceSection()).toHaveTextContent("Bloqueaste las notificaciones de Ludoteca. Para recibir avisos, permitilas para este sitio desde la configuración del navegador.");
    expect(within(deviceSection()).queryByRole("button")).not.toBeInTheDocument();
  });

  it("Notificación de prueba", async () => {
    device.state = { option: "on", deviceCount: 1, busy: null };
    device.sendTest.mockResolvedValue({ kind: "testSent" });
    renderScreen({ deviceCount: 1 });

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Mandar una de prueba" }));

    expect(await screen.findByText("Te mandamos una de prueba")).toBeInTheDocument();
  });

  it("Desactivar en un dispositivo", async () => {
    device.state = { option: "on", deviceCount: 2, busy: null };
    device.deactivate.mockResolvedValue({ kind: "deactivated" });
    renderScreen({ deviceCount: 2 });

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Dejar de recibirlos acá" }));

    expect(await screen.findByText("Este dispositivo ya no recibe los avisos")).toBeInTheDocument();
  });

  it("sin claves dice que no están configurados", () => {
    device.state = { option: "notConfigured", deviceCount: 0, busy: null };

    renderScreen({ publicKey: null });

    expect(deviceSection()).toHaveTextContent("Los avisos todavía no están configurados en esta app.");
  });

  it("Cambiar los días", async () => {
    actions.saveNoticeDaysAction.mockResolvedValue({ ok: true, data: { change: "updated", settings: { ...DEFAULT_NOTICE_SETTINGS, chargeNoticeDays: 5 } } });
    renderScreen();
    const days = screen.getByRole("spinbutton", { name: "Días antes de cada cobro" });

    await userEvent.clear(days);
    await userEvent.type(days, "5");
    await userEvent.tab();

    expect(actions.saveNoticeDaysAction).toHaveBeenCalledWith("chargeNoticeDays", "5");
    expect(await screen.findByText("Avisos guardados")).toBeInTheDocument();
  });

  it("guardar lo mismo dice «Ya estaba así», y un error se muestra", async () => {
    actions.saveNoticeDaysAction
      .mockResolvedValueOnce({ ok: true, data: { change: "unchanged", settings: DEFAULT_NOTICE_SETTINGS } })
      .mockResolvedValueOnce({ ok: false, error: { code: "NOTICE_DAYS_OUT_OF_RANGE", message: "Los días de aviso van de 0 a 60" } });
    renderScreen();
    const days = screen.getByRole("spinbutton", { name: "Días antes de que algo venza" });

    await userEvent.click(days);
    await userEvent.tab();
    expect(await screen.findByText("Ya estaba así")).toBeInTheDocument();
    await userEvent.clear(days);
    await userEvent.type(days, "61");
    await userEvent.tab();

    expect(await screen.findByText("Los días de aviso van de 0 a 60")).toBeInTheDocument();
  });

  it("Usuario nuevo", () => {
    renderScreen();

    const toggles = screen.getByRole("region", { name: "Qué te avisamos" });

    expect(within(toggles).getByRole("switch", { name: "Antes de agregar algo que ya tenés" })).not.toBeChecked();
    expect(within(toggles).getByRole("switch", { name: "Juegos que querés y están gratis" })).toBeChecked();
  });

  it("prende un aviso y lo dice", async () => {
    actions.saveNoticeToggleAction.mockResolvedValue({ ok: true, data: { change: "updated", settings: { ...DEFAULT_NOTICE_SETTINGS, warnBeforeAddingOwned: true } } });
    renderScreen();

    await userEvent.click(screen.getByRole("switch", { name: "Antes de agregar algo que ya tenés" }));

    expect(actions.saveNoticeToggleAction).toHaveBeenCalledWith("warnBeforeAddingOwned", true);
    expect(await screen.findByText("Aviso prendido")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Antes de agregar algo que ya tenés" })).toBeChecked();
  });

  it("«Bajadas de precio» no se puede accionar y dice «Próximamente»", () => {
    renderScreen();

    const priceDrops = screen.getByRole("switch", { name: "Bajadas de precio" });

    expect(priceDrops).toBeDisabled();
    expect(screen.getByText("Próximamente")).toBeInTheDocument();
  });

  it.each([
    { kind: "notReady", text: "El navegador no pudo preparar los avisos en este dispositivo. Recargá la página y probá de nuevo." },
    { kind: "keyRejected", text: "Los avisos no están bien configurados en Ludoteca, así que no se pueden activar. No es un problema de tu dispositivo." },
    { kind: "serviceFailed", text: "Falló el servicio de notificaciones del navegador. Probá de nuevo en un rato o con otro navegador." },
  ])("cuando el navegador falla con $kind, dice qué pasó en lugar del error genérico", async ({ kind, text }) => {
    device.activate.mockResolvedValue({ kind });
    renderScreen();

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Recibir avisos en este dispositivo" }));

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByText("No pudimos activar los avisos en este dispositivo. Probá de nuevo.")).not.toBeInTheDocument();
  });

  it("con la clave rechazada no le habla de claves al usuario: el detalle queda en el log", async () => {
    device.activate.mockResolvedValue({ kind: "keyRejected" });
    renderScreen();

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Recibir avisos en este dispositivo" }));

    const message = await screen.findByText(/no están bien configurados en Ludoteca/);
    expect(message).not.toHaveTextContent(/VAPID|clave/i);
  });

  it("si activar falla sin un motivo conocido, dice que no pudo activarlos", async () => {
    device.activate.mockResolvedValue({ kind: "error", message: null });
    renderScreen();

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Recibir avisos en este dispositivo" }));

    expect(await screen.findByText("No pudimos activar los avisos en este dispositivo. Probá de nuevo.")).toBeInTheDocument();
  });

  it("si dejar de recibirlos falla sin un motivo conocido, lo dice con su propio texto", async () => {
    device.state = { option: "on", deviceCount: 1, busy: null };
    device.deactivate.mockResolvedValue({ kind: "error", message: null });
    renderScreen({ deviceCount: 1 });

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Dejar de recibirlos acá" }));

    expect(await screen.findByText("No pudimos dejar de mandarte avisos a este dispositivo. Probá de nuevo.")).toBeInTheDocument();
    expect(screen.queryByText(/No pudimos activar/)).not.toBeInTheDocument();
  });

  it("si la de prueba falla sin un motivo conocido, lo dice con su propio texto", async () => {
    device.state = { option: "on", deviceCount: 1, busy: null };
    device.sendTest.mockResolvedValue({ kind: "error", message: null });
    renderScreen({ deviceCount: 1 });

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Mandar una de prueba" }));

    expect(await screen.findByText("No pudimos mandar la notificación de prueba. Probá de nuevo.")).toBeInTheDocument();
    expect(screen.queryByText(/No pudimos activar/)).not.toBeInTheDocument();
  });

  it("si el servidor manda su propio texto, lo muestra en lugar del de la acción", async () => {
    device.state = { option: "on", deviceCount: 1, busy: null };
    device.sendTest.mockResolvedValue({ kind: "error", message: "No pudimos conectarnos con la base. Probá de nuevo." });
    renderScreen({ deviceCount: 1 });

    await userEvent.click(within(deviceSection()).getByRole("button", { name: "Mandar una de prueba" }));

    expect(await screen.findByText("No pudimos conectarnos con la base. Probá de nuevo.")).toBeInTheDocument();
    expect(screen.queryByText("No pudimos mandar la notificación de prueba. Probá de nuevo.")).not.toBeInTheDocument();
  });
});
