import { Suspense } from "react";

import { OfflineApp } from "./offline-app";

/**
 * Sin datos del usuario: el service worker la guarda al instalarse y la sirve en la URL que no llegó
 * (`08` design.md §4 y §5). Todo lo que muestra sale del dispositivo, en el navegador.
 */
export default function OfflinePage() {
  return (
    <Suspense>
      <OfflineApp />
    </Suspense>
  );
}
