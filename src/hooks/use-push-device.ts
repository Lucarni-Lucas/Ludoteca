"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { removePushDeviceAction, savePushDeviceAction, sendTestNotificationAction } from "@/app/(app)/settings/notices/actions";
import { isStandaloneDisplay } from "@/device/display-mode";
import {
  createPushDeviceAccess,
  type PushDeviceAccess,
  PushDeviceUnavailableError,
  PushKeyRejectedError,
  PushServiceFailedError,
} from "@/device/push-device";
import { isAppleMobile } from "@/model/device/install-option";
import { type PushOption, pushOption, type PushPermission } from "@/model/device/push-option";
import { logger } from "@/shared/logger";

export type PushBusy = "activate" | "deactivate" | "test" | null;

/**
 * Cómo terminó una acción: la pantalla elige el texto; `error` trae el del servidor, si lo hay. `notReady`,
 * `keyRejected` y `serviceFailed` son fallas del navegador con su propio texto, para saber qué pasó.
 */
export type PushOutcome =
  | Readonly<{ kind: "activated" | "deactivated" | "testSent" | "denied" | "notReady" | "keyRejected" | "serviceFailed" }>
  | Readonly<{ kind: "error"; message: string | null }>;

/** La falla del navegador que corresponde a cada error con nombre de `device/push-device.ts`. */
function browserFailure(error: unknown): PushOutcome {
  if (error instanceof PushDeviceUnavailableError) {
    return { kind: "notReady" };
  }

  if (error instanceof PushKeyRejectedError) {
    return { kind: "keyRejected" };
  }

  return error instanceof PushServiceFailedError ? { kind: "serviceFailed" } : { kind: "error", message: null };
}

type Detected = Readonly<{ ios: boolean; standalone: boolean; permission: PushPermission; endpoint: string | null }>;

type UsePushDeviceOptions = Readonly<{
  /** `null` sin claves VAPID. */
  publicKey: string | null;
  deviceCount: number;
  access?: PushDeviceAccess;
}>;

/**
 * «Este dispositivo» de Ajustes › Avisos (`09` design.md §10). Lo del navegador se lee recién al montar, para que el
 * servidor y el navegador dibujen lo mismo; el permiso se pide solo al activar.
 */
export function usePushDevice({ publicKey, deviceCount: initialCount, access: injected }: UsePushDeviceOptions) {
  const access = useMemo(() => injected ?? createPushDeviceAccess(), [injected]);
  const [detected, setDetected] = useState<Detected | null>(null);
  const [deviceCount, setDeviceCount] = useState(initialCount);
  const [busy, setBusy] = useState<PushBusy>(null);

  useEffect(() => {
    let cancelled = false;

    async function detect(): Promise<void> {
      const permission = access.permission();
      const current = await access.current().catch((error: unknown) => {
        // La pantalla sigue y ofrece activarlos; el porqué queda en la consola.
        logger.warn("No se pudo leer la suscripción de este dispositivo", { error });
        return null;
      });

      // Si el navegador renovó la suscripción, el servidor se entera al abrir la pantalla.
      if (current && permission === "granted" && publicKey) {
        const saved = await savePushDeviceAction(current);

        if (!cancelled && saved.ok) {
          setDeviceCount(saved.data.deviceCount);
        }
      }

      if (!cancelled) {
        setDetected({
          ios: isAppleMobile({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints }),
          standalone: isStandaloneDisplay(),
          permission,
          endpoint: current?.endpoint ?? null,
        });
      }
    }

    void detect();
    return () => {
      cancelled = true;
    };
  }, [access, publicKey]);

  const option: PushOption | null = detected
    ? pushOption({
        configured: publicKey !== null,
        supported: access.supported,
        ios: detected.ios,
        standalone: detected.standalone,
        permission: detected.permission,
        subscribed: detected.endpoint !== null,
      })
    : null;

  const withBusy = useCallback(async (kind: Exclude<PushBusy, null>, work: () => Promise<PushOutcome>): Promise<PushOutcome> => {
    setBusy(kind);

    try {
      return await work();
    } catch (error) {
      // Queda en la consola del navegador: sin esto no se supo que la vista previa bloqueaba el service worker.
      logger.error("Falló una acción de los avisos en este dispositivo", { action: kind, error });
      return browserFailure(error);
    } finally {
      setBusy(null);
    }
  }, []);

  const activate = useCallback(
    () =>
      withBusy("activate", async () => {
        const permission = await access.requestPermission();
        setDetected((previous) => (previous ? { ...previous, permission } : previous));

        if (permission !== "granted" || !publicKey) {
          return { kind: "denied" };
        }

        const device = await access.subscribe(publicKey);
        const saved = await savePushDeviceAction(device);

        if (!saved.ok) {
          return { kind: "error", message: saved.error.message };
        }

        setDeviceCount(saved.data.deviceCount);
        setDetected((previous) => (previous ? { ...previous, endpoint: device.endpoint } : previous));
        return { kind: "activated" };
      }),
    [access, publicKey, withBusy],
  );

  const deactivate = useCallback(
    () =>
      withBusy("deactivate", async () => {
        const endpoint = (await access.unsubscribe()) ?? detected?.endpoint ?? null;

        if (endpoint) {
          const removed = await removePushDeviceAction(endpoint);

          if (removed.ok) {
            setDeviceCount(removed.data.deviceCount);
          }
        }

        setDetected((previous) => (previous ? { ...previous, endpoint: null } : previous));
        return { kind: "deactivated" };
      }),
    [access, detected?.endpoint, withBusy],
  );

  const sendTest = useCallback(
    () =>
      withBusy("test", async () => {
        const endpoint = detected?.endpoint;

        if (!endpoint) {
          return { kind: "error", message: null };
        }

        const sent = await sendTestNotificationAction(endpoint);
        return sent.ok ? { kind: "testSent" } : { kind: "error", message: sent.error.message };
      }),
    [detected?.endpoint, withBusy],
  );

  return { option, deviceCount, busy, activate, deactivate, sendTest };
}
