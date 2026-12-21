import Link from "next/link";
import { useTranslations } from "next-intl";

import { GearIcon, PlusIcon, SearchIcon } from "./icons";
import { Logo } from "./Logo";
import { SECTIONS, type SectionId } from "./sections";
import styles from "./TopNav.module.css";

const BAR_ICON_SIZE = 22;
/** La lupa lleva a «¿Lo tengo?» con el cursor en su buscador; la sección, sin moverlo (10a design.md §5). */
const SEARCH_SHORTCUT_HREF = "/check?focus=search";

type TopNavProps = Readonly<{
  activeSection: SectionId | null;
  settingsActive: boolean;
}>;

/**
 * La barra de arriba en todos los anchos, con un solo DOM que el CSS acomoda: en el celu el logo, la lupa, el «+» y el
 * engranaje; desde 1024 px suma las secciones, y desde 1280 el buscador y «Agregar juego» con su texto.
 */
export function TopNav({ activeSection, settingsActive }: TopNavProps) {
  const t = useTranslations("nav");
  // En «¿Lo tengo?» el buscador es la pantalla: dos controles no hacen lo mismo.
  const showSearch = activeSection !== "check";

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/library" aria-label={t("logo")} className={styles.brand}>
          <Logo />
        </Link>
        <nav aria-label={t("main")} className={styles.nav}>
          {SECTIONS.map(({ id, href }) => (
            <Link key={id} href={href} aria-current={id === activeSection ? "page" : undefined} className={styles.link}>
              {t(`sections.${id}`)}
            </Link>
          ))}
        </nav>
        <div className={styles.tools}>
          {showSearch ? (
            <>
              <form action="/check" method="get" role="search" className={styles.searchForm}>
                <label className={styles.search}>
                  <SearchIcon />
                  <span className={styles.visuallyHidden}>{t("search")}</span>
                  <input type="search" name="q" placeholder={t("searchPlaceholder")} className={styles.searchInput} />
                </label>
              </form>
              <Link href={SEARCH_SHORTCUT_HREF} aria-label={t("search")} className={styles.searchShortcut}>
                <SearchIcon size={BAR_ICON_SIZE} />
              </Link>
            </>
          ) : null}
          <Link href="/add" className={styles.add}>
            <PlusIcon size={BAR_ICON_SIZE} />
            <span className={styles.addText}>{t("addGame")}</span>
          </Link>
          <Link
            href="/settings"
            aria-label={t("settings")}
            aria-current={settingsActive ? "page" : undefined}
            className={styles.settings}
          >
            <GearIcon />
          </Link>
        </div>
      </div>
    </header>
  );
}
