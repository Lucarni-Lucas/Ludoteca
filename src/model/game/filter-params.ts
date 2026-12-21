import {
  type CopyKindFilter,
  GAME_MARKS,
  type GameMark,
  type HiddenFilter,
  type LibraryFilters,
  LOST_KIND,
  NO_FILTERS,
  NO_RANGE,
  type NumberRange,
} from "@/model/game/filters";
import { DEFAULT_SORT, LIBRARY_SORTS, type LibrarySort } from "@/model/game/sort";
import { COPY_KINDS } from "@/model/copy/copy";
import { STATUS_GROUPS, type StatusGroup } from "@/model/status/status-group";

export type LibraryView = Readonly<{
  filters: LibraryFilters;
  sort: LibrarySort;
  /** El grupo de estados abierto en la PC. No es un filtro: abrir uno no cambia la lista (`10b1` design.md §3). */
  openGroup?: StatusGroup;
}>;

export const DEFAULT_LIBRARY_VIEW: LibraryView = { filters: NO_FILTERS, sort: DEFAULT_SORT };

const LIST_SEPARATOR = ",";
const RANGE_SEPARATOR = "-";
const COPY_KIND_FILTERS: readonly CopyKindFilter[] = [...COPY_KINDS, LOST_KIND];

function readList(params: URLSearchParams, key: string): readonly string[] {
  return params.get(key)?.split(LIST_SEPARATOR).filter(Boolean) ?? [];
}

function readAllowed<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]): readonly T[] {
  return readList(params, key).filter((value): value is T => (allowed as readonly string[]).includes(value));
}

function parseBound(text: string | undefined): number | null {
  if (!text) {
    return null;
  }

  const value = Number(text);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function readRange(params: URLSearchParams, key: string): NumberRange {
  const text = params.get(key);

  if (!text?.includes(RANGE_SEPARATOR)) {
    return NO_RANGE;
  }

  const [min, max] = text.split(RANGE_SEPARATOR);
  return { min: parseBound(min), max: parseBound(max) };
}

function readSort(params: URLSearchParams): LibrarySort {
  const [sort] = readAllowed(params, "sort", LIBRARY_SORTS);
  return sort ?? DEFAULT_SORT;
}

// «1» es el de siempre: los links guardados con «Mostrar ocultos» siguen andando.
const HIDDEN_PARAMS: Readonly<Record<Exclude<HiddenFilter, "exclude">, string>> = { include: "1", only: "solo" };
const MARK_PARAMS: Readonly<Record<GameMark, string>> = { endless: "sin-fin", hundred_percent: "100" };

function readHidden(params: URLSearchParams): HiddenFilter {
  const value = params.get("hidden");
  const found = (Object.keys(HIDDEN_PARAMS) as Exclude<HiddenFilter, "exclude">[]).find((key) => HIDDEN_PARAMS[key] === value);
  return found ?? "exclude";
}

function readMarks(params: URLSearchParams): readonly GameMark[] {
  const values = readList(params, "marcas");
  return GAME_MARKS.filter((mark) => values.includes(MARK_PARAMS[mark]));
}

/** Una etiqueta puede tener comas: va repetida, una vez por etiqueta (`07` design.md §10). */
const TAG_PARAM = "etiqueta";

function readTags(params: URLSearchParams): Readonly<{ tags?: readonly string[] }> {
  const tags = params.getAll(TAG_PARAM).filter((tag) => tag.trim() !== "");
  return tags.length > 0 ? { tags } : {};
}

const OPEN_GROUP_PARAM = "open";

/** Sin ningún estado elegido no hay grupo abierto: la pantalla mostraría un grupo y la lista, todos los juegos. */
function hasOpenGroup({ statusIds, groups }: LibraryFilters): boolean {
  return statusIds.length > 0 || groups.length > 0;
}

function readOpenGroup(params: URLSearchParams, filters: LibraryFilters): Readonly<{ openGroup?: StatusGroup }> {
  const [openGroup] = readAllowed<StatusGroup>(params, OPEN_GROUP_PARAM, STATUS_GROUPS);
  return openGroup && hasOpenGroup(filters) ? { openGroup } : {};
}

/** Un parámetro inválido se ignora: la URL se puede editar a mano y nunca tiene que romper la pantalla. */
export function parseLibraryView(search: string): LibraryView {
  const params = new URLSearchParams(search);
  const filters: LibraryFilters = {
    statusIds: readList(params, "status"),
    groups: readAllowed<StatusGroup>(params, "group", STATUS_GROUPS),
    storeIds: readList(params, "store"),
    kinds: readAllowed(params, "kind", COPY_KIND_FILTERS),
    duration: readRange(params, "dur"),
    played: readRange(params, "played"),
    score: readRange(params, "score"),
    title: params.get("q") ?? "",
    hidden: readHidden(params),
    marks: readMarks(params),
    ...readTags(params),
  };

  return { filters, sort: readSort(params), ...readOpenGroup(params, filters) };
}

function writeList(params: URLSearchParams, key: string, values: readonly string[]): void {
  if (values.length > 0) {
    params.set(key, values.join(LIST_SEPARATOR));
  }
}

function writeRange(params: URLSearchParams, key: string, { min, max }: NumberRange): void {
  if (min !== null || max !== null) {
    params.set(key, `${min ?? ""}${RANGE_SEPARATOR}${max ?? ""}`);
  }
}

export function serializeLibraryView({ filters, sort, openGroup }: LibraryView): string {
  const params = new URLSearchParams();

  writeList(params, "status", filters.statusIds);
  writeList(params, "group", filters.groups);

  if (openGroup && hasOpenGroup(filters)) {
    params.set(OPEN_GROUP_PARAM, openGroup);
  }

  writeList(params, "store", filters.storeIds);
  writeList(params, "kind", filters.kinds);
  writeRange(params, "dur", filters.duration);
  writeRange(params, "played", filters.played);
  writeRange(params, "score", filters.score);

  if (filters.title !== "") {
    params.set("q", filters.title);
  }

  if (filters.hidden !== "exclude") {
    params.set("hidden", HIDDEN_PARAMS[filters.hidden]);
  }

  writeList(params, "marcas", filters.marks.map((mark) => MARK_PARAMS[mark]));

  for (const tag of filters.tags ?? []) {
    params.append(TAG_PARAM, tag);
  }

  if (sort !== DEFAULT_SORT) {
    params.set("sort", sort);
  }

  return params.toString();
}
