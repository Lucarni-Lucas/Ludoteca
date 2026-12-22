import { useTranslations } from "next-intl";

import { Ghost } from "@/components/art/Ghost";
import controls from "@/components/ui/controls.module.css";
import { EmptyState } from "@/components/ui/EmptyState";

export function NoResults({ onClear }: Readonly<{ onClear: () => void }>) {
  const t = useTranslations("library");

  return (
    <EmptyState art={<Ghost />} text={t("noResults")}>
      <button type="button" className={controls.secondary} onClick={onClear}>
        {t("clearFilters")}
      </button>
    </EmptyState>
  );
}
