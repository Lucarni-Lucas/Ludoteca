"use client";

import { usePathname } from "next/navigation";

import { isSettingsPath, sectionForPath } from "@/components/layout/sections";

const SETTINGS_PAGES = { "/settings/statuses": "statuses", "/settings/notices": "notices" } as const;

export type SettingsPage = (typeof SETTINGS_PAGES)[keyof typeof SETTINGS_PAGES] | "account";

/** Qué opción de Ajustes está a la vista. `/settings` lleva a Cuenta, así que es la de siempre. */
export function useSettingsPage(): SettingsPage {
  const pathname = usePathname();
  return pathname in SETTINGS_PAGES ? SETTINGS_PAGES[pathname as keyof typeof SETTINGS_PAGES] : "account";
}

export function useActiveSection() {
  const pathname = usePathname();

  return { section: sectionForPath(pathname), isSettings: isSettingsPath(pathname) };
}
