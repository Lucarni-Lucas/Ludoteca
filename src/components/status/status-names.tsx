"use client";

import { useTranslations } from "next-intl";
import { createContext, type ReactNode, useContext } from "react";

import {
  ABANDONED_KEY,
  BACKLOG_KEY,
  COMPLETED_KEY,
  PAUSED_KEY,
  PLAYED_KEY,
  PLAYING_KEY,
  type Status,
  TRIED_KEY,
  WISHLIST_KEY,
} from "@/model/status/status";

import { statusName } from "./status-text";

type NamedStatus = Pick<Status, "name" | "systemKey">;

type DefaultKey = Parameters<ReturnType<typeof useTranslations<"status.defaults">>>[0];

/** El nombre actual de cada estado de fábrica, por su `system_key`, para los textos que los nombran. */
export type StatusNames = Readonly<{
  playing: string;
  paused: string;
  wishlist: string;
  backlog: string;
  completed: string;
  played: string;
  abandoned: string;
  tried: string;
}>;

const StatusNamesContext = createContext<readonly NamedStatus[]>([]);

type StatusNamesProviderProps = Readonly<{ statuses: readonly NamedStatus[]; children: ReactNode }>;

/** Las páginas que ya cargan los estados los pasan acá (`07` design.md §17). */
export function StatusNamesProvider({ statuses, children }: StatusNamesProviderProps) {
  return <StatusNamesContext.Provider value={statuses}>{children}</StatusNamesContext.Provider>;
}

/**
 * Todo texto que nombra un estado dice su nombre actual: un estado de fábrica renombrado conserva su función
 * (`07` design.md §17). Sin proveedor, o si el estado no está, vale el nombre de fábrica del idioma elegido.
 */
export function useStatusNames(): StatusNames {
  const statuses = useContext(StatusNamesContext);
  const t = useTranslations("status");

  function nameOf(systemKey: DefaultKey): string {
    const found = statuses.find((status) => status.systemKey === systemKey);
    return found ? statusName(found, t) : t(`defaults.${systemKey}`);
  }

  return {
    playing: nameOf(PLAYING_KEY),
    paused: nameOf(PAUSED_KEY),
    wishlist: nameOf(WISHLIST_KEY),
    backlog: nameOf(BACKLOG_KEY),
    completed: nameOf(COMPLETED_KEY),
    played: nameOf(PLAYED_KEY),
    abandoned: nameOf(ABANDONED_KEY),
    tried: nameOf(TRIED_KEY),
  };
}
