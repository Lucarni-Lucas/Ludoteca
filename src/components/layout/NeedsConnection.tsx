import { useTranslations } from "next-intl";

import type { OfflineMode } from "@/model/device/offline-screen";

import styles from "./NeedsConnection.module.css";

/** En lugar de una pantalla que no anda sin conexión, como Agregar o Importar (`08` design.md §9). */
export function NeedsConnection({ mode }: Readonly<{ mode: OfflineMode }>) {
  const t = useTranslations("offline.needsConnection");

  return (
    <section className={styles.panel}>
      <p className={styles.text}>{t(mode)}</p>
    </section>
  );
}
