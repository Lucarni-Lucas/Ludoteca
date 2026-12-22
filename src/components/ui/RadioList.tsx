"use client";

import { moveFocusWithArrows } from "./arrow-focus";
import { OptionRow } from "./OptionRow";
import styles from "./RadioList.module.css";

type RadioOption<Value extends string> = Readonly<{ value: Value; label: string; count?: number }>;

type RadioListProps<Value extends string> = Readonly<{
  label: string;
  options: readonly RadioOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}>;

/**
 * Una sola opción de una lista. Son botones y no `input` nativos: con los nativos, la primera flecha ya elegiría, y
 * elegir el orden aplica y cierra el menú (`10b1` design.md §5).
 */
export function RadioList<Value extends string>({ label, options, value, onChange }: RadioListProps<Value>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      // Recibe el foco solo al tocar entre dos opciones: desde ahí las flechas también andan.
      tabIndex={-1}
      className={styles.list}
      onKeyDown={(event) => moveFocusWithArrows(event, { wrap: false })}
    >
      {options.map((option) => (
        <OptionRow
          key={option.value}
          role="radio"
          checked={option.value === value}
          label={option.label}
          count={option.count}
          onClick={() => onChange(option.value)}
        />
      ))}
    </div>
  );
}
