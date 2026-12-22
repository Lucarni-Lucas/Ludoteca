import Link from "next/link";
import { useTranslations } from "next-intl";

import { Chest } from "@/components/art/Chest";
import controls from "@/components/ui/controls.module.css";
import { EmptyState } from "@/components/ui/EmptyState";
import { ImportIcon, PlusIcon } from "@/components/ui/icons";

const ICON_SIZE = 18;

/** Una biblioteca sin juegos no muestra filtros: ofrece las dos formas de empezar, agregar uno o importar. */
export function LibraryEmpty() {
  const t = useTranslations("library");

  return (
    <EmptyState art={<Chest />} title={t("empty")} text={t("emptyHint")}>
      <Link href="/add" className={controls.primary}>
        <PlusIcon size={ICON_SIZE} />
        {t("emptyAction")}
      </Link>
      <Link href="/import" className={controls.secondary}>
        <ImportIcon size={ICON_SIZE} />
        {t("emptyImport")}
      </Link>
    </EmptyState>
  );
}
