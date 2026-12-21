"use client";

import { useTranslations } from "next-intl";
import { type KeyboardEvent, useEffect, useRef } from "react";

import { CheckBuy } from "@/components/check/CheckBuy";
import { CheckNoMatch } from "@/components/check/CheckNoMatch";
import { CheckResult } from "@/components/check/CheckResult";
import { RecentSearches } from "@/components/check/RecentSearches";
import { PageHeader } from "@/components/layout/PageHeader";
import controls from "@/components/ui/controls.module.css";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { useCheckSearch } from "@/hooks/use-check-search";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useRecentSearches } from "@/hooks/use-recent-searches";
import type { LibraryGame } from "@/model/game/library-game";
import { latestPriceSeen, showsWhereToBuy } from "@/model/game/price-seen";

import styles from "./page.module.css";

const SEARCH_ICON_SIZE = 22;
const CLEAR_ICON_SIZE = 20;

type CheckScreenProps = Readonly<{
  games: readonly LibraryGame[];
  initialQuery: string;
  today: string;
  /** Llegó por la lupa de la barra: el cursor va al buscador al abrir. */
  focusSearch?: boolean;
}>;

/** Lo anotado más recientemente, solo en los juegos que no son tuyos (`06` design.md §11). */
function buyOf(game: LibraryGame, today: string) {
  const latest = showsWhereToBuy(game) ? latestPriceSeen(game.pricesSeen ?? []) : null;
  return latest ? <CheckBuy gameId={game.id} seen={latest} today={today} /> : undefined;
}

export function CheckScreen({ games, initialQuery, today, focusSearch = false }: CheckScreenProps) {
  const t = useTranslations();
  const inputRef = useRef<HTMLInputElement>(null);
  const { query, setQuery, search } = useCheckSearch(games, initialQuery);
  const recent = useRecentSearches(query);
  const { mode } = useConnectivity();
  const empty = query.trim() === "";

  useEffect(() => {
    if (focusSearch) {
      inputRef.current?.focus();
    }
  }, [focusSearch]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter") {
      recent.remember(query);
    }
  }

  function clear(): void {
    setQuery("");
    inputRef.current?.focus();
  }

  function pick(text: string): void {
    setQuery(text);
    recent.remember(text);
  }

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <PageHeader title={t("nav.sections.check")} />
        <p className={styles.subtitle}>
          <span className={styles.narrowOnly}>{t("check.subtitleShort")}</span>
          <span className={styles.wideOnly}>{t("check.subtitle")}</span>
        </p>
      </div>

      <label className={styles.searchField}>
        <SearchIcon size={SEARCH_ICON_SIZE} />
        <span className={controls.visuallyHidden}>{t("check.searchLabel")}</span>
        <input
          ref={inputRef}
          className={styles.searchInput}
          type="search"
          placeholder={t("check.searchLabel")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        {empty ? null : (
          <button type="button" className={styles.clear} aria-label={t("check.clear")} onClick={clear}>
            <CloseIcon size={CLEAR_ICON_SIZE} />
          </button>
        )}
      </label>

      <div className={styles.columns}>
        <div className={styles.results}>
          {search.kind === "tooShort" ? (
            <p className={styles.tooShort} data-empty={empty ? "true" : undefined}>
              {t("check.tooShort")}
            </p>
          ) : null}

          {search.kind === "results" && search.results.length > 0 ? (
            <>
              <p className={styles.count}>{t("check.results", { count: search.results.length })}</p>
              {search.results.map((game) => (
                <CheckResult key={game.id} game={game} buy={buyOf(game, today)} />
              ))}
            </>
          ) : null}

          {search.kind === "results" && search.results.length === 0 ? <CheckNoMatch query={query.trim()} offline={mode !== "online"} /> : null}
        </div>

        {/* En el celu, las recientes aparecen solo con el buscador vacío (Movil-LoTengo.dc.html). */}
        <aside className={styles.aside} data-searching={search.kind === "results" ? "true" : undefined}>
          <RecentSearches searches={recent.recent} onPick={pick} />
        </aside>
      </div>
    </div>
  );
}
