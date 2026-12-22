"use client";

import { useTranslations } from "next-intl";
import { type MouseEvent, useState } from "react";

import { ChevronDownIcon, SortIcon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/Menu";
import { Modal } from "@/components/ui/Modal";
import { RadioList } from "@/components/ui/RadioList";
import { isWideScreen } from "@/components/ui/screen-width";
import { LIBRARY_SORTS, type LibrarySort as SortOption } from "@/model/game/sort";

import styles from "./LibrarySort.module.css";

const SORT_ICON_SIZE = 18;
const CHEVRON_SIZE = 16;

type LibrarySortProps = Readonly<{
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
}>;

/** Un solo botón: en la PC abre un menú y en el celu, una hoja. Elegir aplica y cierra. */
export function LibrarySort({ sort, onSortChange }: LibrarySortProps) {
  const t = useTranslations("library.sort");
  const [sheetOpen, setSheetOpen] = useState(false);

  function openSheetWhenNarrow(event: MouseEvent<HTMLButtonElement>): void {
    if (!isWideScreen()) {
      event.preventDefault();
      setSheetOpen(true);
    }
  }

  function options(close: () => void) {
    function choose(option: SortOption): void {
      onSortChange(option);
      close();
    }

    return (
      <RadioList
        label={t("label")}
        options={LIBRARY_SORTS.map((option) => ({ value: option, label: t(`options.${option}`) }))}
        value={sort}
        onChange={choose}
      />
    );
  }

  return (
    <>
      <Menu
        label={t("label")}
        buttonLabel={t("button", { option: t(`options.${sort}`) })}
        buttonClassName={styles.button}
        button={
          <>
            <SortIcon size={SORT_ICON_SIZE} />
            <span className={styles.wide}>{t(`options.${sort}`)}</span>
            <span className={styles.narrow}>{t(`short.${sort}`)}</span>
            <ChevronDownIcon size={CHEVRON_SIZE} />
          </>
        }
        align="end"
        onButtonClick={openSheetWhenNarrow}
      >
        {(close) => (
          <>
            <p className={styles.menuTitle}>{t("label")}</p>
            {options(close)}
          </>
        )}
      </Menu>
      <Modal open={sheetOpen} onOpenChange={setSheetOpen} title={t("label")} sheet="content">
        <div className={styles.sheetOptions}>{options(() => setSheetOpen(false))}</div>
      </Modal>
    </>
  );
}
