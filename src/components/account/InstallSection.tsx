import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import type { InstallOption } from "@/model/device/install-option";

import styles from "./InstallSection.module.css";

type InstallSectionProps = Readonly<{
  /** `null` mientras no se sabe la plataforma. */
  option: InstallOption | null;
  onInstall: () => void;
}>;

/**
 * «Instalar la app» en Ajustes › Cuenta (`08` design.md §12): el botón donde el navegador lo permite, los pasos en
 * iPhone y, si no, en qué navegadores se instala. Abierta desde la app instalada no se muestra.
 */
export function InstallSection({ option, onInstall }: InstallSectionProps) {
  const t = useTranslations("settings.install");

  if (option === null || option === "installed") {
    return null;
  }

  return (
    <section className={styles.block}>
      <h3 className={styles.title}>{t("title")}</h3>
      {option === "prompt" ? (
        <button type="button" className={controls.secondary} onClick={onInstall}>
          {t("button")}
        </button>
      ) : (
        <p className={styles.text}>{t(option)}</p>
      )}
    </section>
  );
}
