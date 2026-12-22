import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CardCopies } from "@/components/copy/CardCopies";
import { StatusBadge } from "@/components/status/StatusBadge";
import { useStatusText } from "@/components/status/status-text";
import { ClockIcon, StarIcon } from "@/components/ui/icons";
import { CheckMark } from "@/components/ui/OptionRow";
import { effectiveCover, formatCardHours, hasPlayedHours, type LibraryGame, playedHours } from "@/model/game/library-game";
import { useScoreText } from "@/hooks/use-score-text";
import { showsWhereToBuy } from "@/model/game/price-seen";
import { formatScore } from "@/model/game/score";

import { AbandonNote } from "./AbandonNote";
import { BuyInfo } from "./BuyInfo";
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
  const played = playedText(game, t);

  return (
    <>
      <GameCover
        title={game.title}
        coverUrl={effectiveCover(game)}
        variant="card"
        // Cualquier juego sin copias, esté en el estado que esté (`04` design.md §19).
        dashed={game.copies.length === 0}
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
      </span>
    </>
  );
}

/**
 * El tercer renglón. Va fuera del link, porque un botón no puede ir adentro, y el CSS lo ubica: tocar «2 copias» no
 * abre la ficha (`10b1` design.md §6).
 */
function CopiesRow({ game }: Readonly<{ game: LibraryGame }>) {
  const t = useTranslations("library.card");

  return (
    <div className={styles.copiesRow}>
      <CardCopies title={game.title} copies={game.copies} />
      {game.source === "manual" ? <span className={styles.mark}>{t("manual")}</span> : null}
      {game.hidden ? <span className={styles.mark}>{t("hidden")}</span> : null}
      <span className={styles.actions}>
        {showsWhereToBuy(game) ? <BuyInfo title={game.title} prices={game.pricesSeen ?? []} /> : null}
        {game.abandonment ? <AbandonNote title={game.title} abandonment={game.abandonment} /> : null}
      </span>
    </div>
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
        <span className={styles.check}>
          <CheckMark checked={selection.selected} />
        </span>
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
  return (
    <article className={styles.item} data-selecting={selection ? "" : undefined}>
      <Wrapper game={game} selection={selection}>
        <CardContents game={game} showScoreLabel={showScoreLabel} />
      </Wrapper>
      <CopiesRow game={game} />
    </article>
  );
}
