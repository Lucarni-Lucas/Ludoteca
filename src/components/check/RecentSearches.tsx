import { useTranslations } from "next-intl";

import { ArrowUpRightIcon } from "@/components/ui/icons";

import styles from "./RecentSearches.module.css";

const ARROW_SIZE = 16;

type RecentSearchesProps = Readonly<{
  searches: readonly string[];
  onPick: (search: string) => void;
}>;

export function RecentSearches({ searches, onPick }: RecentSearchesProps) {
  const t = useTranslations("check");

  if (searches.length === 0) {
    return null;
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{t("recent")}</h2>
      {searches.map((search) => (
        <button key={search} type="button" className={styles.search} onClick={() => onPick(search)}>
          {search}
          <ArrowUpRightIcon size={ARROW_SIZE} />
        </button>
      ))}
    </section>
  );
}
