import { FilterContent, type FilterValues, offeredFilters } from "./filter-sections";

export type FilterPanelProps = FilterValues;

/** Todos los filtros juntos, uno debajo del otro: el contenido de la hoja del celu. */
export function FilterPanel(props: FilterPanelProps) {
  return offeredFilters(props.tags).map((filter) => (
    <FilterContent key={filter} filter={filter} aspect="sheet" {...props} />
  ));
}
