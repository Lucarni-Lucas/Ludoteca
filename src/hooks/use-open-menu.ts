"use client";

import { useState } from "react";

/** Cuál de los menús de un renglón está abierto. `track("store")` va en el `onOpenChange` del suyo. */
export function useOpenMenu<MenuId extends string>() {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);

  function track(menu: MenuId): (open: boolean) => void {
    // Al pasar de un menú a otro, el aviso del que se cierra puede llegar después del que se abre.
    const withoutIt = (current: MenuId | null) => (current === menu ? null : current);
    return (open) => setOpenMenu((current) => (open ? menu : withoutIt(current)));
  }

  return { openMenu, track };
}
