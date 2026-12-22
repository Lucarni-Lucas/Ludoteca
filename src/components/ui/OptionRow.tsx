import type { ReactNode } from "react";

import { OPTION_PROPS } from "./arrow-focus";
import { CheckIcon } from "./icons";
import styles from "./OptionRow.module.css";

/** El CSS la ajusta al tamaño de la casilla. */
const CHECK_ICON_SIZE = 14;

type OptionRowProps = Readonly<{
  /** `checkbox` se suma a las demás; `radio` reemplaza a la elegida. Sin él, es un botón que aplica y ya. */
  role?: "checkbox" | "radio";
  checked?: boolean;
  /** En lugar de la casilla o el redondel: el punto de un estado. */
  mark?: ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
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
export function OptionRow({ role, checked = false, mark, label, count, onClick }: OptionRowProps) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role ? checked : undefined}
      className={styles.row}
      onClick={onClick}
      {...OPTION_PROPS}
    >
      {mark ?? <OptionMark role={role} checked={checked} />}
      <span className={styles.label}>{label}</span>
      {count === undefined ? null : (
        <>
          {" "}
          <span className={styles.count}>{count}</span>
        </>
      )}
    </button>
  );
}
