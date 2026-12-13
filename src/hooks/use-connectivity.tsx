"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { type DataAge, dataAge } from "@/model/device/data-age";
import type { ConnectivityMode } from "@/model/device/offline-screen";

/** Mientras se ve el aviso, la edad de los datos se vuelve a calcular cada minuto. */
const AGE_REFRESH_MS = 60_000;

export type Connectivity = Readonly<{
  mode: ConnectivityMode;
  /** La fecha de la copia del dispositivo; `null` si no hay. */
  savedAt: string | null;
  /** Qué tan viejos son los datos de la copia; `null` si no hay copia. */
  age: DataAge | null;
  /** Se puede guardar solo con la página del servidor: sin ella, la pantalla muestra la copia (`08` design.md §8). */
  canSave: boolean;
}>;

const ONLINE: Connectivity = { mode: "online", savedAt: null, age: null, canSave: true };

// Fuera de AppShell (ingreso, tests de una sección sola) todo sigue como si hubiera conexión.
const ConnectivityContext = createContext<Connectivity>(ONLINE);

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function browserMode(): ConnectivityMode {
  return navigator.onLine ? "online" : "offline";
}

// En el servidor vale «en línea»: así el primer render del navegador coincide y no hay error de hidratación.
function serverMode(): ConnectivityMode {
  return "online";
}

/** Un número que cambia cada minuto mientras `ticking`: obliga a recalcular la edad de los datos. */
function useMinuteTick(ticking: boolean): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!ticking) {
      return;
    }

    const timer = setInterval(() => setTick((previous) => previous + 1), AGE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [ticking]);

  return tick;
}

type ConnectivityProviderProps = Readonly<{
  savedAt: string | null;
  /** La página sin conexión fija el modo; la página normal lo toma de `navigator.onLine`. */
  mode?: ConnectivityMode;
  children: ReactNode;
}>;

export function ConnectivityProvider({ savedAt, mode: fixedMode, children }: ConnectivityProviderProps) {
  const detected = useSyncExternalStore(subscribe, browserMode, serverMode);
  const mode = fixedMode ?? detected;
  const tick = useMinuteTick(mode !== "online");

  const value = useMemo<Connectivity>(
    () => ({
      mode,
      savedAt,
      age: savedAt === null ? null : dataAge(savedAt, new Date()),
      canSave: mode === "online",
    }),
    // El tick no se lee: está para recalcular la edad cada minuto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, savedAt, tick],
  );

  return <ConnectivityContext.Provider value={value}>{children}</ConnectivityContext.Provider>;
}

export function useConnectivity(): Connectivity {
  return useContext(ConnectivityContext);
}
