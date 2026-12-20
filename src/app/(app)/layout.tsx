import type { ReactNode } from "react";

import { requireSessionUser } from "@/security/session";

import { AppShell } from "./app-shell";

export default async function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Sin sesión, lleva al ingreso antes de armar el marco.
  await requireSessionUser();

  return <AppShell>{children}</AppShell>;
}
