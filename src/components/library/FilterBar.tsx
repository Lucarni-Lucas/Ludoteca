import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { chipClassName } from "@/components/ui/Chip";
import { ChevronDownIcon } from "@/components/ui/icons";
import { Menu, type MenuWidth } from "@/components/ui/Menu";
import { useFittingItems } from "@/hooks/use-fitting-items";
import { countMoreFilters, type NumberRange, rangeKind } from "@/model/game/filters";

import { FilterContent, type FilterId, type FilterValues, offeredFilters, useKindLabel } from "./filter-sections";
import styles from "./FilterBar.module.css";

const CHEVRON_SIZE = 16;
/** Los dos que siempre van juntos en «Más filtros». */
const MORE_FILTERS = ["marks", "hidden"] as const satisfies readonly FilterId[];

type MoreFilterId = (typeof MORE_FILTERS)[number];
type BarFilterId = Exclude<FilterId, MoreFilterId>;
type MenuId = BarFilterId | "more";

const MENU_WIDTHS: Readonly<Partial<Record<BarFilterId, MenuWidth>>> = { duration: "range", played: "range", score: "range" };

type FilterBarProps = FilterValues &
  Readonly<{
    /** Sin ella no hay nada para limpiar, y el botón no aparece. */
    onClear?: () => void;
    /** Lo que va a la derecha: «Seleccionar». */
    children?: ReactNode;
  }>;

type FilterMenuProps = Readonly<{
  /** «Tienda», o «Tienda: Steam» si está activo. */
  text: string;
  label: string;
  active: boolean;
  width?: MenuWidth;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}>;

function isBarFilter(id: FilterId): id is BarFilterId {
  return !MORE_FILTERS.some((more) => more === id);
}

function FilterMenu({ text, label, active, width, onOpenChange, children }: FilterMenuProps) {
  return (
    <Menu
      label={label}
      active={active}
      width={width}
      onOpenChange={onOpenChange}
      buttonClassName={`${chipClassName("md")} ${styles.pill}`}
      button={
        <>
          <span className={styles.text}>{text}</span>
          <ChevronDownIcon size={CHEVRON_SIZE} />
        </>
      }
    >
      {() => children}
    </Menu>
  );
}

/** Qué dice el botón de cada filtro: qué filtra, si tiene una sola cosa elegida, o cuántas. */
function useFilterTexts({ filters, stores }: Pick<FilterValues, "filters" | "stores">) {
  const t = useTranslations("filters");
  const kindLabel = useKindLabel();

  function options(name: string, selected: readonly string[], labelOf: (id: string) => string | undefined): string {
    const [first] = selected;
    const value = selected.length === 1 ? labelOf(first) : undefined;

    if (selected.length === 0) {
      return name;
    }

    return value === undefined ? t("active.many", { name, count: selected.length }) : t("active.one", { name, value });
  }

  function range(name: string, value: NumberRange, unit: "hours" | "score"): string {
    const kind = rangeKind(value);
    const bounds = { min: String(value.min), max: String(value.max) };
    return kind === null ? name : t("active.one", { name, value: t(`range.${unit}.${kind}`, bounds) });
  }

  const texts: Readonly<Record<BarFilterId, (name: string) => string>> = {
    store: (name) => options(name, filters.storeIds, (id) => stores.find((store) => store.id === id)?.name),
    kind: (name) => options(name, filters.kinds, () => kindLabel(filters.kinds[0])),
    duration: (name) => range(name, filters.duration, "hours"),
    played: (name) => range(name, filters.played, "hours"),
    score: (name) => range(name, filters.score, "score"),
    tags: (name) => options(name, filters.tags ?? [], (tag) => tag),
  };

  return texts;
}

/** Los filtros en la PC: un botón por filtro, que dice qué filtra, con su menú (`10b1` design.md §2 y §4). */
export function FilterBar({ onClear, children, ...values }: FilterBarProps) {
  const t = useTranslations();
  const texts = useFilterTexts(values);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const { rowProps, overflow, itemProps } = useFittingItems<HTMLDivElement>({ paused: openMenu !== null });

  const barFilters = offeredFilters(values.tags).filter(isBarFilter);
  const nameOf = (filter: BarFilterId) => t(`filters.names.${filter}`);
  const isActive = (filter: BarFilterId) => texts[filter](nameOf(filter)) !== nameOf(filter);
  // Los que no entran en el renglón son secciones de «Más filtros», y se cuentan con las suyas.
  const overflowing = barFilters.filter((filter) => overflow.includes(filter));
  const moreCount = countMoreFilters(values.filters) + overflowing.filter(isActive).length;
  const more = t("filters.names.more");

  function track(menu: MenuId): (open: boolean) => void {
    // Al pasar de un menú a otro, el aviso del que se cierra puede llegar después del que se abre.
    const withoutIt = (current: MenuId | null) => (current === menu ? null : current);
    return (open) => setOpenMenu((current) => (open ? menu : withoutIt(current)));
  }

  return (
    <div className={styles.bar}>
      <div className={styles.filters} {...rowProps}>
        {barFilters.map((filter) => (
          <span key={filter} className={styles.item} {...itemProps(filter)}>
            <FilterMenu
              label={nameOf(filter)}
              text={texts[filter](nameOf(filter))}
              active={isActive(filter)}
              width={MENU_WIDTHS[filter]}
              onOpenChange={track(filter)}
            >
              <FilterContent filter={filter} aspect="menu" {...values} />
            </FilterMenu>
          </span>
        ))}
        <span className={styles.item}>
          <FilterMenu
            label={more}
            text={moreCount > 0 ? t("filters.active.many", { name: more, count: moreCount }) : more}
            active={moreCount > 0}
            width={overflowing.map((filter) => MENU_WIDTHS[filter]).find(Boolean)}
            onOpenChange={track("more")}
          >
            {[...overflowing, ...MORE_FILTERS].map((filter) => (
              <FilterContent key={filter} filter={filter} aspect="menu" {...values} />
            ))}
          </FilterMenu>
        </span>
        {onClear ? (
          <button type="button" className={styles.clear} onClick={onClear}>
            {t("library.clearFilters")}
          </button>
        ) : null}
      </div>
      {children ? <div className={styles.aside}>{children}</div> : null}
    </div>
  );
}
