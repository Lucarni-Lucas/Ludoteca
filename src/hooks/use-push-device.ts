"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { removePushDeviceAction, savePushDeviceAction, sendTestNotificationAction } from "@/app/(app)/settings/notices/actions";
import { isStandaloneDisplay } from "@/device/display-mode";
import { createPushDeviceAccess, type PushDeviceAccess } from "@/device/push-device";
import { isAppleMobile } from "@/model/device/install-option";
import { type PushOption, pushOption, type PushPermission } from "@/model/device/push-option";

export type PushBusy = "activate" | "deactivate" | "test" | null;

/** Cómo terminó una acción: la pantalla elige el texto; `error` trae el del servidor, si lo hay. */
export type PushOutcome =
  | Readonly<{ kind: "activated" | "deactivated" | "testSent" | "denied" }>
  | Readonly<{ kind: "error"; message: string | null }>;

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
      const current = await access.current().catch(() => null);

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
    } catch {
      // Una falla del navegador (sin service worker listo, permiso revocado a mitad): la pantalla lo dice.
      return { kind: "error", message: null };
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
