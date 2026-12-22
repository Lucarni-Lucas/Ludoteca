import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { useCopyText } from "@/components/copy/copy-text";
import { HELP, type HelpText } from "@/components/ui/help-texts";
import { COPY_KINDS } from "@/model/copy/copy";
import {
  type CopyKindFilter,
  DURATION_PRESETS,
  GAME_MARKS,
  type GameMark,
  type LibraryFilters,
  LOST_KIND,
  PLAYED_PRESETS,
  toggleOption,
} from "@/model/game/filters";
import type { LibraryCounts, StoreOption, TagOption } from "@/model/game/summary";

import type { FilterAspect } from "./FilterSection";
import { HiddenFilter } from "./HiddenFilter";
import { OptionFilter } from "./OptionFilter";
import { RangeFilter } from "./RangeFilter";

const KIND_FILTERS: readonly CopyKindFilter[] = [...COPY_KINDS, LOST_KIND];
const KIND_HELP: Partial<Record<CopyKindFilter, HelpText>> = { family: HELP.family, other: HELP.other, [LOST_KIND]: HELP.lost };
const MARK_HELP: Partial<Record<GameMark, HelpText>> = { endless: HELP.endless };

/** Los filtros que no son de estado ni de título, en el orden de la barra y de la hoja. */
export const FILTER_IDS = ["store", "kind", "duration", "played", "score", "tags", "marks", "hidden"] as const;

export type FilterId = (typeof FILTER_IDS)[number];

export type FilterValues = Readonly<{
  filters: LibraryFilters;
  counts: LibraryCounts;
  stores: readonly StoreOption[];
  /** Sin etiquetas en los juegos que se ven, el filtro no aparece. */
  tags?: readonly TagOption[];
  onChange: (changes: Partial<LibraryFilters>) => void;
}>;

type SectionProps = FilterValues & Readonly<{ aspect: FilterAspect }>;

export function useKindLabel(): (kind: CopyKindFilter) => string {
  const t = useTranslations("filters");
  const copyText = useCopyText();
  return (kind) => (kind === LOST_KIND ? t("lost") : copyText.kind(kind));
}

function StoreSection({ aspect, filters, counts, stores, onChange }: SectionProps) {
  const t = useTranslations("filters");

  return (
    <OptionFilter
      aspect={aspect}
      title={t("questions.store")}
      searchLabel={t("find.store")}
      options={stores.map(({ id, name }) => ({ id, label: name, count: counts.stores[id] ?? 0 }))}
      selected={filters.storeIds}
      onToggle={(id) => onChange({ storeIds: toggleOption(filters.storeIds, id) })}
    />
  );
}

function KindSection({ aspect, filters, counts, onChange }: SectionProps) {
  const t = useTranslations("filters.questions");
  const kindLabel = useKindLabel();

  return (
    <OptionFilter
      aspect={aspect}
      title={t("kind")}
      options={KIND_FILTERS.map((kind) => ({
        id: kind,
        label: kindLabel(kind),
        count: counts.kinds[kind],
        help: KIND_HELP[kind],
      }))}
      selected={filters.kinds}
      onToggle={(id) => onChange({ kinds: toggleOption(filters.kinds, id as CopyKindFilter) })}
    />
  );
}

function DurationSection({ aspect, filters, onChange }: SectionProps) {
  const t = useTranslations("filters");

  return (
    <RangeFilter
      aspect={aspect}
      title={t("questions.duration")}
      unit="h"
      range={filters.duration}
      presets={DURATION_PRESETS}
      minPlaceholder="0"
      maxPlaceholder={t("noTop")}
      hint={t("endlessHint")}
      onChange={(duration) => onChange({ duration })}
    />
  );
}

function PlayedSection({ aspect, filters, onChange }: SectionProps) {
  const t = useTranslations("filters");

  return (
    <RangeFilter
      aspect={aspect}
      title={t("questions.played")}
      unit="h"
      range={filters.played}
      presets={PLAYED_PRESETS}
      minPlaceholder="0"
      maxPlaceholder={t("noTop")}
      onChange={(played) => onChange({ played })}
    />
  );
}

function ScoreSection({ aspect, filters, onChange }: SectionProps) {
  const t = useTranslations("filters.questions");

  return (
    <RangeFilter
      aspect={aspect}
      title={t("score")}
      range={filters.score}
      minPlaceholder="0.0"
      maxPlaceholder="10.0"
      step="0.1"
      onChange={(score) => onChange({ score })}
    />
  );
}

function TagsSection({ aspect, filters, tags = [], onChange }: SectionProps) {
  const t = useTranslations("filters");
  const selected = filters.tags ?? [];

  return (
    <OptionFilter
      aspect={aspect}
      title={t("names.tags")}
      searchLabel={t("find.tag")}
      options={tags.map(({ tag, count }) => ({ id: tag, label: tag, count }))}
      selected={selected}
      onToggle={(id) => onChange({ tags: toggleOption(selected, id) })}
    />
  );
}

function MarksSection({ aspect, filters, counts, onChange }: SectionProps) {
  const t = useTranslations("filters.marks");

  return (
    <OptionFilter
      aspect={aspect}
      title={t("title")}
      options={GAME_MARKS.map((mark) => ({ id: mark, label: t(mark), count: counts.marks[mark], help: MARK_HELP[mark] }))}
      selected={filters.marks}
      onToggle={(id) => onChange({ marks: toggleOption(filters.marks, id as GameMark) })}
    />
  );
}

function HiddenSection({ aspect, filters, counts, onChange }: SectionProps) {
  return (
    <HiddenFilter
      aspect={aspect}
      value={filters.hidden}
      count={counts.hidden}
      onChange={(hidden) => onChange({ hidden })}
    />
  );
}

const SECTIONS: Readonly<Record<FilterId, (props: SectionProps) => ReactNode>> = {
  store: StoreSection,
  kind: KindSection,
  duration: DurationSection,
  played: PlayedSection,
  score: ScoreSection,
  tags: TagsSection,
  marks: MarksSection,
  hidden: HiddenSection,
};

/** El filtro por etiqueta aparece solo si hay etiquetas para elegir (`07` design.md §10). */
export function offeredFilters(tags: readonly TagOption[] = []): readonly FilterId[] {
  return FILTER_IDS.filter((id) => id !== "tags" || tags.length > 0);
}

export function FilterContent({ filter, ...props }: SectionProps & Readonly<{ filter: FilterId }>) {
  const Section = SECTIONS[filter];
  return <Section {...props} />;
}
