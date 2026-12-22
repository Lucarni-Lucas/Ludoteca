import { useTranslations } from "next-intl";
import type { ChangeEvent } from "react";

import { Chip } from "@/components/ui/Chip";
import { isSameRange, NO_RANGE, type NumberRange, type RangePreset } from "@/model/game/filters";

import { type FilterAspect, FilterSection } from "./FilterSection";
import styles from "./RangeFilter.module.css";

type RangeFilterProps = Readonly<{
  aspect: FilterAspect;
  title: string;
  unit?: string;
  range: NumberRange;
  presets?: readonly RangePreset[];
  minPlaceholder: string;
  maxPlaceholder: string;
  step?: string;
  hint?: string;
  onChange: (range: NumberRange) => void;
}>;

type BoundFieldProps = Pick<RangeFilterProps, "step"> &
  Readonly<{ label: string; placeholder: string; value: number | null; onChange: (value: number | null) => void }>;

function BoundField({ label, placeholder, step, value, onChange }: BoundFieldProps) {
  function write(event: ChangeEvent<HTMLInputElement>): void {
    const text = event.target.value;
    onChange(text === "" ? null : Number(text));
  }

  return (
    <label className={styles.field}>
      {label}
      <input
        className={styles.input}
        type="number"
        min="0"
        step={step}
        inputMode="decimal"
        placeholder={placeholder}
        value={value ?? ""}
        onChange={write}
      />
    </label>
  );
}

/** «Desde» y «Hasta», con los rangos rápidos arriba. */
export function RangeFilter({
  aspect,
  title,
  unit,
  range,
  presets = [],
  minPlaceholder,
  maxPlaceholder,
  step,
  hint,
  onChange,
}: RangeFilterProps) {
  const t = useTranslations("filters");
  const withUnit = (label: string) => (unit ? t("withUnit", { label, unit }) : label);

  return (
    <FilterSection aspect={aspect} title={title}>
      <div className={styles[aspect]}>
        {presets.length > 0 ? (
          <div className={styles.presets}>
            {presets.map((preset) => {
              const active = isSameRange(range, preset.range);

              return (
                <Chip
                  key={preset.id}
                  size={aspect === "menu" ? "sm" : "md"}
                  label={t(`presets.${preset.id}`)}
                  pressed={active}
                  onClick={() => onChange(active ? NO_RANGE : preset.range)}
                />
              );
            })}
          </div>
        ) : null}
        <div className={styles.fields}>
          <BoundField
            label={withUnit(t("from"))}
            placeholder={minPlaceholder}
            step={step}
            value={range.min}
            onChange={(min) => onChange({ ...range, min })}
          />
          <BoundField
            label={withUnit(t("to"))}
            placeholder={maxPlaceholder}
            step={step}
            value={range.max}
            onChange={(max) => onChange({ ...range, max })}
          />
        </div>
        {hint ? <p className={styles.hint}>{hint}</p> : null}
      </div>
    </FilterSection>
  );
}
