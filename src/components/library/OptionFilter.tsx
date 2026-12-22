import { useTranslations } from "next-intl";

import { Chip } from "@/components/ui/Chip";
import type { HelpText } from "@/components/ui/help-texts";
import { HelpTip } from "@/components/ui/HelpTip";
import { MenuSearch } from "@/components/ui/MenuSearch";
import { OptionRow } from "@/components/ui/OptionRow";

import { type FilterAspect, FilterSection } from "./FilterSection";
import styles from "./OptionFilter.module.css";

export type FilterOption = Readonly<{ id: string; label: string; count: number; help?: HelpText }>;

type OptionFilterProps = Readonly<{
  aspect: FilterAspect;
  title: string;
  options: readonly FilterOption[];
  selected: readonly string[];
  onToggle: (id: string) => void;
  /** «Buscar tienda»: en el menú, con muchas opciones. */
  searchLabel?: string;
}>;

type OptionProps = Pick<OptionFilterProps, "selected" | "onToggle"> & Readonly<{ option: FilterOption }>;

function MenuOption({ option, selected, onToggle }: OptionProps) {
  return (
    <div className={styles.row}>
      <OptionRow
        role="checkbox"
        checked={selected.includes(option.id)}
        label={option.label}
        count={option.count}
        onClick={() => onToggle(option.id)}
      />
      {option.help ? <HelpTip help={option.help} /> : null}
    </div>
  );
}

function SheetOption({ option, selected, onToggle }: OptionProps) {
  return (
    <span className={styles.chip}>
      <Chip
        label={option.label}
        count={option.count}
        pressed={selected.includes(option.id)}
        onClick={() => onToggle(option.id)}
      />
      {option.help ? <HelpTip help={option.help} /> : null}
    </span>
  );
}

/** Varias opciones que se suman entre sí: tiendas, tipos de copia, etiquetas o marcas. */
export function OptionFilter({ aspect, title, options, selected, onToggle, searchLabel }: OptionFilterProps) {
  const t = useTranslations("filters.find");
  const shared = { selected, onToggle };

  if (aspect === "sheet") {
    return (
      <FilterSection aspect={aspect} title={title}>
        <div className={styles.chips}>
          {options.map((option) => (
            <SheetOption key={option.id} option={option} {...shared} />
          ))}
        </div>
      </FilterSection>
    );
  }

  return (
    <FilterSection aspect={aspect} title={title}>
      {searchLabel ? (
        <MenuSearch items={options} searchLabel={searchLabel} emptyText={t("nothing")}>
          {(option) => <MenuOption key={option.id} option={option} {...shared} />}
        </MenuSearch>
      ) : (
        options.map((option) => <MenuOption key={option.id} option={option} {...shared} />)
      )}
    </FilterSection>
  );
}
