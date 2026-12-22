import { useTranslations } from "next-intl";

import { HELP } from "@/components/ui/help-texts";
import { RadioList } from "@/components/ui/RadioList";
import { HIDDEN_FILTERS, type HiddenFilter as HiddenFilterValue } from "@/model/game/filters";

import { type FilterAspect, FilterSection } from "./FilterSection";

type HiddenFilterProps = Readonly<{
  aspect: FilterAspect;
  value: HiddenFilterValue;
  /** Cuántos ocultos hay en toda la biblioteca. */
  count: number;
  onChange: (value: HiddenFilterValue) => void;
}>;

/** «No mostrar», «Mostrar ocultos» o «Solo ocultos»: una sola a la vez (`04` design.md §22). */
export function HiddenFilter({ aspect, value, count, onChange }: HiddenFilterProps) {
  const t = useTranslations("filters.hidden");

  return (
    <FilterSection aspect={aspect} title={t("title")} help={HELP.hidden}>
      <RadioList
        label={t("title")}
        options={HIDDEN_FILTERS.map((option) => ({
          value: option,
          label: t(option),
          // «No mostrar» no muestra ninguno: su cantidad confundiría.
          count: option === "exclude" ? undefined : count,
        }))}
        value={value}
        onChange={onChange}
      />
    </FilterSection>
  );
}
