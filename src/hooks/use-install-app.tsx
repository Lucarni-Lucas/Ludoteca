"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { isStandaloneDisplay } from "@/device/display-mode";
import { type InstallOption, installOption, isAppleMobile } from "@/model/device/install-option";

/** El evento de Chrome y Edge para abrir su instalación; no está en los tipos del DOM. */
export type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<Readonly<{ outcome: "accepted" | "dismissed" }>>;
};

type InstallPrompt = Readonly<{
  promptEvent: BeforeInstallPromptEvent | null;
  installed: boolean;
  clearPrompt: () => void;
}>;

const NO_PROMPT: InstallPrompt = { promptEvent: null, installed: false, clearPrompt: () => undefined };

const InstallPromptContext = createContext<InstallPrompt>(NO_PROMPT);

/**
 * Montado en el layout raíz: guarda `beforeinstallprompt` apenas llega, que Chrome manda al cargar la página,
 * mucho antes de abrir Ajustes (`08` design.md §12).
 */
export function InstallPromptProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    function onPrompt(event: Event): void {
      // Sin la barra que Chrome mostraría por su cuenta: la instalación se ofrece desde Ajustes.
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    }

    function onInstalled(): void {
      setInstalled(true);
      setPromptEvent(null);
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const clearPrompt = useCallback(() => setPromptEvent(null), []);
  const value = useMemo(() => ({ promptEvent, installed, clearPrompt }), [promptEvent, installed, clearPrompt]);

  return <InstallPromptContext.Provider value={value}>{children}</InstallPromptContext.Provider>;
}

function subscribeNothing(): () => void {
  return () => undefined;
}

/** En el servidor no se sabe la plataforma: la sección se pinta recién en el navegador. */
function useIsBrowser(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}

export type InstallApp = Readonly<{
  /** `null` mientras no se sabe la plataforma (en el servidor). */
  option: InstallOption | null;
  install: () => Promise<void>;
}>;

export function useInstallApp(): InstallApp {
  const { promptEvent, installed, clearPrompt } = useContext(InstallPromptContext);
  const isBrowser = useIsBrowser();

  const option = isBrowser
    ? installOption({
        standalone: installed || isStandaloneDisplay(),
        ios: isAppleMobile({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints }),
        canPrompt: promptEvent !== null,
      })
    : null;

  const install = useCallback(async () => {
    if (!promptEvent) {
      return;
    }

    await promptEvent.prompt();
    // El evento sirve una sola vez: si no se instaló, Chrome manda otro más adelante.
    await promptEvent.userChoice;
    clearPrompt();
  }, [promptEvent, clearPrompt]);

  return { option, install };
}
