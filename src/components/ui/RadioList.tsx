"use client";

import { moveFocusWithArrows, OPTION_PROPS } from "./arrow-focus";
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
      className={styles.list}
      onKeyDown={(event) => moveFocusWithArrows(event, { wrap: false })}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={styles.row}
          onClick={() => onChange(option.value)}
          {...OPTION_PROPS}
        >
          <span className={styles.mark} aria-hidden="true" />
          <span className={styles.label}>{option.label}</span>
          {option.count === undefined ? null : (
            <>
              {" "}
              <span className={styles.count}>{option.count}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}
