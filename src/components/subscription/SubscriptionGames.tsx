"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Fragment } from "react";

import controls from "@/components/ui/controls.module.css";
import type { SubscriptionGame } from "@/model/subscription/linking";

import { useSubscriptionText } from "./subscription-text";
import styles from "./SubscriptionLists.module.css";

type SubscriptionGamesProps = Readonly<{
  games: readonly SubscriptionGame[];
  /** Hay copias Suscripción sin vincular: solo entonces va «Vincular juegos» (spec «Nada para vincular»). */
  canLink: boolean;
  gameHref: (gameId: string) => string;
  onLink: () => void;
}>;

/**
 * «2 juegos: Forza Horizon 5, Ori», cada uno link a su ficha, y «Vincular juegos» si hay copias para vincular. Sin
 * juegos ni copias, una sola línea que dice cómo vincular uno (`09` design.md §7).
 */
export function SubscriptionGames({ games, canLink, gameHref, onLink }: SubscriptionGamesProps) {
  const t = useTranslations("subscriptions.games");
  const text = useSubscriptionText();
  const { named, rest } = text.namedGames(games);

  if (games.length === 0 && !canLink) {
    return <p className={styles.games}>{t("noneHowTo")}</p>;
  }

  return (
    <>
      <p className={styles.games}>
        {games.length === 0 ? t("none") : `${t("count", { count: games.length })} `}
        {named.map((game, index) => (
          <Fragment key={game.gameId}>
            {index > 0 ? ", " : null}
            <Link href={gameHref(game.gameId)}>{game.title}</Link>
          </Fragment>
        ))}
        {rest > 0 ? ` ${t("more", { count: rest })}` : null}
      </p>
      {canLink ? (
        <button type="button" className={controls.secondary} onClick={onLink}>
          {t("link")}
        </button>
      ) : null}
    </>
  );
}
