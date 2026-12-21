import { useTranslations } from "next-intl";

import { RetryIcon } from "./icons";
import styles from "./LoadError.module.css";

/** El error de carga entre las barras (PC-Error.html y Celu-Error.html): «Game over… por ahora» y «Reintentar». */
export function LoadError({ onRetry }: Readonly<{ onRetry: () => void }>) {
  const t = useTranslations("nav");

  return (
    <section className={styles.panel} role="alert">
      <h1 className={styles.title}>{t("loadErrorTitle")}</h1>
      <p className={styles.text}>{t("loadError")}</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        <RetryIcon />
        {t("retry")}
      </button>
    </section>
  );
}
