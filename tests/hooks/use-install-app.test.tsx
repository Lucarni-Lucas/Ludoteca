import { act, render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InstallPromptProvider, useInstallApp } from "@/hooks/use-install-app";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

function ShowOption() {
  return <span>{useInstallApp().option}</span>;
}

function wrapper({ children }: Readonly<{ children: ReactNode }>) {
  return <InstallPromptProvider>{children}</InstallPromptProvider>;
}

function installEvent() {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => undefined),
    userChoice: Promise.resolve({ outcome: "accepted" as const }),
  });
  return event;
}

function dispatch(event: Event) {
  act(() => {
    window.dispatchEvent(event);
  });
}

function standalone(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: matches && query === "(display-mode: standalone)" }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useInstallApp", () => {
  it("Instalar desde Ajustes: con el evento guardado ofrece el botón, que llama a prompt()", async () => {
    standalone(false);
    const { result } = renderHook(() => useInstallApp(), { wrapper });
    const event = installEvent();
    dispatch(event);

    await act(() => result.current.install());

    expect(event.prompt).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it("usa el evento que llegó antes de abrir Ajustes", () => {
    standalone(false);
    const { rerender } = render(<InstallPromptProvider>{null}</InstallPromptProvider>);
    dispatch(installEvent());

    rerender(
      <InstallPromptProvider>
        <ShowOption />
      </InstallPromptProvider>,
    );

    expect(screen.getByText("prompt")).toBeInTheDocument();
  });

  it("Pasos en iPhone", () => {
    standalone(false);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE_SAFARI);

    const { result } = renderHook(() => useInstallApp(), { wrapper });

    expect(result.current.option).toBe("iosSteps");
  });

  it("Ya instalada: abierta desde la app no ofrece instalar", () => {
    standalone(true);

    const { result } = renderHook(() => useInstallApp(), { wrapper });

    expect(result.current.option).toBe("installed");
  });

  it("sin evento ni iPhone, dice en qué navegadores se instala", () => {
    standalone(false);

    const { result } = renderHook(() => useInstallApp(), { wrapper });

    expect(result.current.option).toBe("unsupported");
  });

  it("después de appinstalled la sección desaparece", () => {
    standalone(false);
    const { result } = renderHook(() => useInstallApp(), { wrapper });
    dispatch(installEvent());

    dispatch(new Event("appinstalled"));

    expect(result.current.option).toBe("installed");
  });

  it("después de usar el evento no lo vuelve a ofrecer", async () => {
    standalone(false);
    const { result } = renderHook(() => useInstallApp(), { wrapper });
    dispatch(installEvent());

    await act(() => result.current.install());

    expect(result.current.option).toBe("unsupported");
  });
});
