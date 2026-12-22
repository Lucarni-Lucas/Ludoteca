import { ChipContent } from "./Chip";
import styles from "./SegmentedControl.module.css";

type SegmentedOption<Value extends string> = Readonly<{ value: Value; label: string; count?: number; dot?: string }>;

type SegmentedControlProps<Value extends string> = Readonly<{
  /** Qué se elige: «Grupo de estados». */
  label: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}>;

/** Opciones que se excluyen entre sí, todas a la vista: siempre hay una elegida. */
export function SegmentedControl<Value extends string>({ label, options, value, onChange }: SegmentedControlProps<Value>) {
  return (
    <div role="group" aria-label={label} className={styles.group}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.option}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          <ChipContent label={option.label} count={option.count} dot={option.dot} />
        </button>
      ))}
    </div>
  );
}
