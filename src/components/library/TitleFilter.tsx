import { useTranslations } from "next-intl";

import { FilterIcon } from "@/components/ui/icons";
import { IconField } from "@/components/ui/IconField";

const FILTER_ICON_SIZE = 18;

type TitleFilterProps = Readonly<{
  title: string;
  onTitleChange: (title: string) => void;
}>;

/** El filtro por título: en la barra de la PC y arriba de todo en la hoja del celu. */
export function TitleFilter({ title, onTitleChange }: TitleFilterProps) {
  const t = useTranslations("library");

  return (
    <IconField
      icon={<FilterIcon size={FILTER_ICON_SIZE} />}
      label={t("search")}
      placeholder={t("searchPlaceholder")}
      value={title}
      onChange={onTitleChange}
    />
  );
}
