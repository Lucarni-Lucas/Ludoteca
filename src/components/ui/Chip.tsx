import type { CSSProperties } from "react";

import styles from "./Chip.module.css";
import { CloseIcon } from "./icons";

const REMOVE_ICON_SIZE = 14;

/** `md`, los filtros y la hoja del celu; `sm`, los estados de un grupo y los rangos rápidos. */
export type ChipSize = "md" | "sm";

type ChipContentProps = Readonly<{
  label: string;
  count?: number;
  /** El color del punto, como valor de CSS: el de un estado o el de un grupo. */
  dot?: string;
}>;

export function chipClassName(size: ChipSize): string {
  return `${styles.chip} ${size === "sm" ? styles.small : ""}`;
}

export function Dot({ color }: Readonly<{ color: string }>) {
  return <span className={styles.dot} style={{ "--dot-color": color } as CSSProperties} aria-hidden="true" />;
}

export function ChipContent({ label, count, dot }: ChipContentProps) {
  return (
    <>
      {dot ? <Dot color={dot} /> : null}
      <span className={styles.label}>{label}</span>
      {count === undefined ? null : (
        <>
          {" "}
          <span className={styles.count}>{count}</span>
        </>
      )}
    </>
  );
}

type ChipProps = ChipContentProps & Readonly<{ pressed: boolean; size?: ChipSize; onClick: () => void }>;

/** Una opción que se prende y se apaga: las opciones se suman entre sí. */
export function Chip({ pressed, size = "md", onClick, ...content }: ChipProps) {
  return (
    <button type="button" className={chipClassName(size)} aria-pressed={pressed} onClick={onClick}>
      <ChipContent {...content} />
    </button>
  );
}

type RemovableChipProps = ChipContentProps & Readonly<{ removeLabel: string; onRemove: () => void }>;

/** Algo elegido en otro lado: tocarlo lo saca. */
export function RemovableChip({ removeLabel, onRemove, ...content }: RemovableChipProps) {
  return (
    <button
      type="button"
      className={`${chipClassName("sm")} ${styles.removable}`}
      data-active="true"
      aria-label={removeLabel}
      onClick={onRemove}
    >
      <ChipContent {...content} />
      <CloseIcon size={REMOVE_ICON_SIZE} />
    </button>
  );
}
