"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import controls from "@/components/ui/controls.module.css";
import { CloseIcon, EyeIcon, EyeOffIcon } from "@/components/ui/icons";

import styles from "./SelectionBar.module.css";

const ICON_SIZE = 18;

type SelectionBarProps = Readonly<{
  count: number;
  /** Con los ocultos a la vista, la misma barra permite volver a mostrarlos. */
  markLabel: string;
  /** El dibujo de «Volver a mostrar», en lugar del de «Ocultar». */
  unmark?: boolean;
  pending: boolean;
  errorMessage: string | null;
  onMark: () => void;
  onCancel: () => void;
  disabled?: boolean;
}>;

/**
 * Mientras se eligen juegos (`10b1` design.md §7): en la PC, en el lugar de los filtros; en el celu, cuántos hay en la
 * fila fija y la acción abajo, en el lugar de la barra de secciones.
 */
export function SelectionBar({
  count,
  markLabel,
  unmark = false,
  pending,
  errorMessage,
  onMark,
  onCancel,
  disabled = false,
}: SelectionBarProps) {
  const t = useTranslations();
  const cancel = useRef<HTMLButtonElement>(null);
  const MarkIcon = unmark ? EyeIcon : EyeOffIcon;

  // «Seleccionar», que tenía el foco, ya no está.
  useEffect(() => {
    cancel.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={styles.bar} role="group" aria-label={t("library.selection.label")} data-selection-bar="">
      <span className={styles.count}>{t("library.selection.count", { count })}</span>
      <div className={styles.action}>
        <button type="button" className={styles.mark} disabled={disabled || count === 0 || pending} onClick={onMark}>
          <MarkIcon size={ICON_SIZE} />
          {markLabel}
        </button>
      </div>
      <span className={styles.divider} aria-hidden="true" />
      <button ref={cancel} type="button" className={styles.cancel} onClick={onCancel}>
        <CloseIcon size={ICON_SIZE} />
        <span className={styles.cancelText}>{t("common.cancel")}</span>
      </button>
      {errorMessage ? <p className={`${controls.error} ${styles.error}`}>{errorMessage}</p> : null}
    </div>
  );
}
