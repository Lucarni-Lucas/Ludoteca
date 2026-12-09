import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { GameCover } from "@/components/game/GameCover";
import controls from "@/components/ui/controls.module.css";
import { type Copy, isLost } from "@/model/copy/copy";
import { ownershipVerdict, type OwnershipVerdictKind } from "@/model/copy/ownership";
import { effectiveCover, type LibraryGame } from "@/model/game/library-game";

import { useCheckText } from "./check-text";
import styles from "./CheckResult.module.css";

/** Lima si es tuyo, ámbar si lo podés perder sin comprar nada, sin color en el resto (`06` design.md §5). */
const VERDICT_TONES: Readonly<Record<OwnershipVerdictKind, "lime" | "amber" | "plain">> = {
  owned: "lime",
  family: "amber",
  subscription: "amber",
  lost: "plain",
  none: "plain",
};

type CheckResultProps = Readonly<{
  game: LibraryGame;
  /** «Dónde comprarlo», si corresponde (`06` design.md §11). */
  buy?: ReactNode;
}>;

/** Primero las vigentes; el orden entre ellas no cambia. */
function sortedCopies(copies: readonly Copy[]): readonly Copy[] {
  return [...copies.filter((copy) => !isLost(copy)), ...copies.filter(isLost)];
}

function CopyLine({ copy }: Readonly<{ copy: Copy }>) {
  const t = useTranslations("check");
  const text = useCheckText();
  const lost = isLost(copy);

  return (
    <li className={styles.copy}>
      <span className={lost ? styles.lostStore : styles.store}>{copy.storeName}</span>
      <span className={controls.visuallyHidden}> · </span>
      <span className={styles.copyDetail}>
        {text.copyDetail(copy)}
        {/* El tachado solo no se lee: el lector de pantalla dice que ya no lo tenés. */}
        {lost ? <span className={controls.visuallyHidden}> · {t("copyLost")}</span> : null}
      </span>
    </li>
  );
}

export function CheckResult({ game, buy }: CheckResultProps) {
  const t = useTranslations("check");
  const text = useCheckText();
  const verdict = ownershipVerdict(game.copies);
  const note = text.note(verdict, game.status);

  return (
    <article className={styles.card} data-tone={VERDICT_TONES[verdict.kind]}>
      <span className={styles.cover}>
        <GameCover title={game.title} coverUrl={effectiveCover(game)} variant="check" dashed={game.copies.length === 0} />
      </span>
      <div className={styles.heading}>
        <span className={styles.verdict}>{text.verdict(verdict)}</span>
        <h2 className={styles.title}>
          <Link href={`/games/${game.id}`} className={styles.titleLink}>
            {game.title}
          </Link>
        </h2>
        {game.year ? <span className={styles.year}>{game.year}</span> : null}
      </div>
      {game.copies.length > 0 ? (
        <ul className={styles.copies} aria-label={t("copies", { title: game.title })}>
          {sortedCopies(game.copies).map((copy) => (
            <CopyLine key={copy.id} copy={copy} />
          ))}
        </ul>
      ) : null}
      {note || game.hidden ? (
        <div className={styles.notes}>
          {note ? <p className={styles.note}>{note}</p> : null}
          {game.hidden ? <p className={styles.hiddenNote}>{t("notes.hidden")}</p> : null}
        </div>
      ) : null}
      {buy ? <div className={styles.buy}>{buy}</div> : null}
    </article>
  );
}
