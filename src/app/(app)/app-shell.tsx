"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { BottomNav } from "@/components/layout/BottomNav";
import { NeedsConnection } from "@/components/layout/NeedsConnection";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { TopNav } from "@/components/layout/TopNav";
import { useActiveSection } from "@/hooks/use-active-section";
import { ConnectivityProvider, useConnectivity } from "@/hooks/use-connectivity";
import { useOfflineSnapshot } from "@/hooks/use-offline-snapshot";
import { offlineScreenOf } from "@/model/device/offline-screen";

import styles from "./app-shell.module.css";

type ShellProps = Readonly<{
  avatarInitial: string;
  children: ReactNode;
}>;

/**
 * Conecta la ruta actual con la navegación, que solo recibe datos por props, y pone el aviso de sin conexión.
 * Lo usan la página normal y la de sin conexión, cada una con su `ConnectivityProvider`.
 */
export function ShellFrame({ avatarInitial, children }: ShellProps) {
  const { section, isSettings } = useActiveSection();
  const { mode, age } = useConnectivity();
  const pathname = usePathname();
  const offlineMode = mode === "online" ? null : mode;
  const needsConnection = offlineMode !== null && offlineScreenOf(pathname).kind === "needsConnection";

  return (
    <>
      {offlineMode ? <OfflineBanner mode={offlineMode} age={age} /> : null}
      <TopNav activeSection={section} avatarInitial={avatarInitial} settingsActive={isSettings} />
      <main className={styles.main}>
        {offlineMode && needsConnection ? <NeedsConnection mode={offlineMode} /> : null}
        {/* Oculto y no desmontado: un corte breve no borra lo que se estaba escribiendo en Agregar (`08` design.md §9). */}
        <div className={needsConnection ? undefined : styles.content} hidden={needsConnection}>
          {children}
        </div>
      </main>
      <BottomNav activeSection={section} />
    </>
  );
}

/** La página normal: mantiene al día la copia del dispositivo y toma la conexión del navegador. */
export function AppShell({ avatarInitial, children }: ShellProps) {
  const { savedAt } = useOfflineSnapshot();

  return (
    <ConnectivityProvider savedAt={savedAt}>
      <ShellFrame avatarInitial={avatarInitial}>{children}</ShellFrame>
    </ConnectivityProvider>
  );
}
