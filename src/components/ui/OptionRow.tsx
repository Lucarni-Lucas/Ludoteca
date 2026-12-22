import type { MouseEvent, ReactNode } from "react";

import { OPTION_PROPS } from "./arrow-focus";
import { CheckIcon } from "./icons";
import styles from "./OptionRow.module.css";

/** El CSS la ajusta al tamaño de la casilla. */
const CHECK_ICON_SIZE = 14;

type OptionRowProps = Readonly<{
  /** `checkbox` se suma a las demás; `radio` reemplaza a la elegida. Sin él, es un botón. */
  role?: "checkbox" | "radio";
  /** En un botón, solo si se prende y se apaga: uno que aplica y ya no la lleva. */
  checked?: boolean;
  /** En lugar de la casilla o el redondel: el punto de un estado. */
  mark?: ReactNode;
  label: string;
  /** Si hace falta decir más que el texto: «Quitar el filtro En pausa». */
  ariaLabel?: string;
  /** Un dibujo a la derecha del texto. */
  trailing?: ReactNode;
  count?: number;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}>;

/** La casilla sola: también la usan las tarjetas al seleccionar. */
export function CheckMark({ checked }: Readonly<{ checked: boolean }>) {
  return (
    <span className={styles.check} data-checked={checked} aria-hidden="true">
      {checked ? <CheckIcon size={CHECK_ICON_SIZE} /> : null}
    </span>
  );
}

function OptionMark({ role, checked }: Readonly<{ role: OptionRowProps["role"]; checked: boolean }>) {
  return role === "checkbox" ? (
    <CheckMark checked={checked} />
  ) : (
    <span className={styles.radio} data-checked={checked} aria-hidden="true" />
  );
}

/** Una fila de un menú o de una lista de opciones, con su cantidad a la derecha. */
export function OptionRow({ role, checked, mark, label, ariaLabel, trailing, count, onClick }: OptionRowProps) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role ? (checked ?? false) : undefined}
      aria-pressed={role ? undefined : checked}
      aria-label={ariaLabel}
      className={styles.row}
      onClick={onClick}
      {...OPTION_PROPS}
    >
      {mark ?? <OptionMark role={role} checked={checked ?? false} />}
      <span className={styles.label}>{label}</span>
      {trailing}
      {count === undefined ? null : (
        <>
          {" "}
          <span className={styles.count}>{count}</span>
        </>
      )}
    </button>
  );
}
