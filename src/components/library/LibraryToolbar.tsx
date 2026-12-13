import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";

import styles from "./LibraryToolbar.module.css";

type LibraryToolbarProps = Readonly<{
  title: string;
  onTitleChange: (title: string) => void;
  onStartSelection: () => void;
  /** Elegir juegos es para ocultarlos o mostrarlos: sin conexión no se puede. */
  selectionDisabled?: boolean;
}>;

export function LibraryToolbar({ title, onTitleChange, onStartSelection, selectionDisabled = false }: LibraryToolbarProps) {
  const t = useTranslations("library");

  return (
    <div className={styles.toolbar}>
      <label className={styles.search}>
        <span className={controls.visuallyHidden}>{t("search")}</span>
        {/* type="text": el searchbox de la página es el de ¿Lo tengo?, en el encabezado. */}
        <input
          className={styles.searchInput}
          type="text"
          placeholder={t("searchPlaceholder")}
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
      </label>
      <button type="button" className={controls.secondary} disabled={selectionDisabled} onClick={onStartSelection}>
        {t("select")}
      </button>
    </div>
  );
}
