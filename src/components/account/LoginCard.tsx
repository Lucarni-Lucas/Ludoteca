import { useTranslations } from "next-intl";

import { Key } from "@/components/art/Key";
import { WarningIcon } from "@/components/layout/icons";

import styles from "./LoginCard.module.css";

type LoginCardProps = Readonly<{
  pending: boolean;
  errorMessage: string | null;
  onSignIn: () => void;
}>;

/** El centro de la pantalla de entrada (PC-Entrada.html y Celu-Entrada.html): la llave, el texto y el botón. */
export function LoginCard({ pending, errorMessage, onSignIn }: LoginCardProps) {
  const t = useTranslations("login");

  return (
    <section className={styles.card}>
      <span className={styles.art}>
        <Key />
      </span>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.text}>{t("text")}</p>
      {errorMessage ? (
        <p role="alert" className={styles.error}>
          <span className={styles.errorIcon}>
            <WarningIcon />
          </span>
          <span>{errorMessage}</span>
        </p>
      ) : null}
      <button type="button" className={styles.button} disabled={pending} aria-busy={pending} onClick={onSignIn}>
        {pending ? t("signingIn") : t("signIn")}
      </button>
    </section>
  );
}
