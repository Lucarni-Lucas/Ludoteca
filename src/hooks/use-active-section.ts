"use client";

import { usePathname } from "next/navigation";

import { isSettingsPath, sectionForPath } from "@/components/layout/sections";

const SETTINGS_STATUSES_PATH = "/settings/statuses";

/** Qué opción de Ajustes está a la vista. `/settings` lleva a Cuenta, así que es la de siempre. */
export function useSettingsPage(): "statuses" | "account" {
  return usePathname() === SETTINGS_STATUSES_PATH ? "statuses" : "account";
}

export function useActiveSection() {
  const pathname = usePathname();

  return { section: sectionForPath(pathname), isSettings: isSettingsPath(pathname) };
}
