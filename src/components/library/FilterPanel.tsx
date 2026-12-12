import { useTranslations } from "next-intl";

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

import { HiddenFilter } from "./HiddenFilter";
import { OptionFilter } from "./OptionFilter";
import { RangeFilter } from "./RangeFilter";

const KIND_FILTERS: readonly CopyKindFilter[] = [...COPY_KINDS, LOST_KIND];
const KIND_HELP: Partial<Record<CopyKindFilter, HelpText>> = { family: HELP.family, other: HELP.other, [LOST_KIND]: HELP.lost };
const MARK_HELP: Partial<Record<GameMark, HelpText>> = { endless: HELP.endless };

export type FilterPanelProps = Readonly<{
  filters: LibraryFilters;
  counts: LibraryCounts;
  stores: readonly StoreOption[];
  /** Sin etiquetas en los juegos que se ven, el filtro no aparece. */
  tags?: readonly TagOption[];
  onChange: (changes: Partial<LibraryFilters>) => void;
}>;

export function FilterPanel({ filters, counts, stores, tags = [], onChange }: FilterPanelProps) {
  const t = useTranslations("filters");
  const copyText = useCopyText();
  const kindLabel = (kind: CopyKindFilter) => (kind === LOST_KIND ? t("lost") : copyText.kind(kind));

  return (
    <>
      <RangeFilter
        title={t("duration")}
        aside={t("durationSource")}
        unit="h"
        range={filters.duration}
        presets={DURATION_PRESETS}
        minPlaceholder="0"
        maxPlaceholder={t("noTop")}
        hint={t("endlessHint")}
        onChange={(duration) => onChange({ duration })}
      />
      <RangeFilter
        title={t("played")}
        unit="h"
        range={filters.played}
        presets={PLAYED_PRESETS}
        minPlaceholder="0"
        maxPlaceholder={t("noTop")}
        onChange={(played) => onChange({ played })}
      />
      <RangeFilter
        title={t("score")}
        range={filters.score}
        minPlaceholder="0.0"
        maxPlaceholder="10.0"
        step="0.1"
        onChange={(score) => onChange({ score })}
      />
      <OptionFilter
        title={t("store")}
        options={stores.map(({ id, name }) => ({ id, label: name, count: counts.stores[id] ?? 0 }))}
        selected={filters.storeIds}
        onToggle={(id) => onChange({ storeIds: toggleOption(filters.storeIds, id) })}
      />
      <OptionFilter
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
      <OptionFilter
        title={t("marks.title")}
        options={GAME_MARKS.map((mark) => ({ id: mark, label: t(`marks.${mark}`), count: counts.marks[mark], help: MARK_HELP[mark] }))}
        selected={filters.marks}
        onToggle={(id) => onChange({ marks: toggleOption(filters.marks, id as GameMark) })}
      />
      {tags.length > 0 ? (
        <OptionFilter
          title={t("tags")}
          options={tags.map(({ tag, count }) => ({ id: tag, label: tag, count }))}
          selected={filters.tags ?? []}
          onToggle={(id) => onChange({ tags: toggleOption(filters.tags ?? [], id) })}
        />
      ) : null}
      <HiddenFilter value={filters.hidden} onChange={(hidden) => onChange({ hidden })} />
    </>
  );
}
