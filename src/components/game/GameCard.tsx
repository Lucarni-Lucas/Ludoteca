import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";

import { CopyChips } from "@/components/copy/CopyChips";
import { StatusBadge } from "@/components/status/StatusBadge";
import { useStatusText } from "@/components/status/status-text";
import { ClockIcon, StarIcon } from "@/components/ui/icons";
import { effectiveCover, formatCardHours, hasPlayedHours, type LibraryGame, playedHours } from "@/model/game/library-game";
import { useScoreText } from "@/hooks/use-score-text";
import { showsWhereToBuy } from "@/model/game/price-seen";
import { formatScore } from "@/model/game/score";

import { AbandonNote } from "./AbandonNote";
import { BuyNote } from "./BuyNote";
import { GameCover } from "./GameCover";
import styles from "./GameCard.module.css";

const CLOCK_ICON_SIZE = 13;
const STAR_ICON_SIZE = 12;

type GameCardProps = Readonly<{
  game: LibraryGame;
  /** En el modo de selección la tarjeta es un botón; `selected` indica si está elegida. */
  selection?: Readonly<{ selected: boolean; onToggle: () => void }>;
  /** «Mostrar etiqueta del puntaje»: «9.8 · Excelente» (`07` design.md §11). */
  showScoreLabel?: boolean;
}>;

type CardTranslator = ReturnType<typeof useTranslations<"library.card">>;

function playedText(game: LibraryGame, t: CardTranslator): string | null {
  if (!hasPlayedHours(game)) {
    return null;
  }

  const hours = playedHours(game);
  return hours > 0 ? t("hours", { hours: formatCardHours(hours, t("thousandsSeparator")) }) : t("notStarted");
}

function CardContents({ game, showScoreLabel = false }: Readonly<{ game: LibraryGame; showScoreLabel?: boolean }>) {
  const t = useTranslations("library.card");
  const scoreLabel = useScoreText(showScoreLabel).label(game.score);
  const statusText = useStatusText();
  // Cualquier juego sin copias, esté en el estado que esté (`04` design.md §19).
  const notBought = game.copies.length === 0;
  const played = playedText(game, t);

  return (
    <>
      <GameCover
        title={game.title}
        coverUrl={effectiveCover(game)}
        variant="card"
        dashed={notBought}
        dimmed={game.hidden}
      />
      <span className={styles.details}>
        <span className={styles.titleRow}>
          <span className={styles.title}>{game.title}</span>
          {played ? (
            <span className={styles.played}>
              <ClockIcon size={CLOCK_ICON_SIZE} />
              {played}
            </span>
          ) : null}
        </span>
        <span className={styles.statusRow}>
          <span className={styles.status}>
            <StatusBadge group={game.status.group} color={game.status.color}>
              {statusText.label(game.status, game.hundredPercent ?? false)}
            </StatusBadge>
          </span>
          {/* En el celu va a la derecha del estado; en la PC, el CSS lo lleva sobre la portada. */}
          {game.score === null ? null : (
            <span className={styles.score}>
              <StarIcon size={STAR_ICON_SIZE} />
              {formatScore(game.score)}
              {scoreLabel ? <span className={styles.scoreLabel}>{` · ${scoreLabel}`}</span> : null}
            </span>
          )}
        </span>
        <span className={styles.chips}>
          {game.source === "manual" ? <span className={styles.badge}>{t("manual")}</span> : null}
          {game.hidden ? <span className={styles.badge}>{t("hidden")}</span> : null}
          <CopyChips copies={game.copies} notBought={notBought} />
          {/* El lugar del «i»: el botón va fuera del link y se ubica encima (`07` design.md §8). */}
          {game.abandonment ? <span className={styles.abandonSpace} aria-hidden="true" /> : null}
        </span>
        {showsWhereToBuy(game) ? <BuyNote prices={game.pricesSeen ?? []} /> : null}
      </span>
    </>
  );
}

function Wrapper({ game, selection, children }: GameCardProps & Readonly<{ children: ReactNode }>) {
  const t = useTranslations("library.card");

  if (selection) {
    return (
      <button
        type="button"
        className={styles.card}
        aria-pressed={selection.selected}
        aria-label={t("select", { title: game.title })}
        onClick={selection.onToggle}
      >
        {children}
      </button>
    );
  }

  return (
    <Link href={`/games/${game.id}`} className={styles.card} aria-label={t("open", { title: game.title })}>
      {children}
    </Link>
  );
}

/** Un solo DOM para los dos anchos: el CSS la pasa de fila de lista a tarjeta de grilla. */
export function GameCard({ game, selection, showScoreLabel }: GameCardProps) {
  const anchor = game.abandonment ? ({ "--abandon-anchor": `--abandon-${game.id}` } as CSSProperties) : undefined;

  return (
    <article className={styles.item} style={anchor}>
      <Wrapper game={game} selection={selection}>
        <CardContents game={game} showScoreLabel={showScoreLabel} />
      </Wrapper>
      {game.abandonment ? <AbandonNote title={game.title} abandonment={game.abandonment} /> : null}
    </article>
  );
}
