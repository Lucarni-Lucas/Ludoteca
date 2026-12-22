import { memo, type MouseEvent } from "react";

import { GameCard } from "@/components/game/GameCard";
import type { LibraryGame } from "@/model/game/library-game";

import styles from "./LibraryGrid.module.css";

type LibraryCardProps = Readonly<{
  game: LibraryGame;
  selected: boolean;
  onToggleSelected?: (gameId: string) => void;
  showScoreLabel?: boolean;
}>;

type LibraryGridProps = Readonly<{
  games: readonly LibraryGame[];
  /** Con estos dos, las tarjetas pasan a ser botones que se eligen. */
  selectedIds?: ReadonlySet<string>;
  onToggleSelected?: (gameId: string) => void;
  /** Ya se tocó «Seleccionar», pero las tarjetas todavía son links: tocar una la elige en vez de abrirla. */
  onChooseEarly?: (gameId: string) => void;
  showScoreLabel?: boolean;
}>;

/** Con `memo`, elegir un juego o filtrar no vuelve a armar las tarjetas que no cambian (`10b1` design.md §15). */
const LibraryCard = memo(function LibraryCard({ game, selected, onToggleSelected, showScoreLabel }: LibraryCardProps) {
  return (
    <GameCard
      game={game}
      showScoreLabel={showScoreLabel}
      selection={onToggleSelected ? { selected, onToggle: () => onToggleSelected(game.id) } : undefined}
    />
  );
});

export function LibraryGrid({ games, selectedIds, onToggleSelected, onChooseEarly, showScoreLabel }: LibraryGridProps) {
  function chooseEarly(event: MouseEvent<HTMLDivElement>, choose: (gameId: string) => void): void {
    const link = (event.target as Element).closest("a");
    const game = games[[...event.currentTarget.children].findIndex((card) => card.contains(link))];

    if (link && game) {
      event.preventDefault();
      event.stopPropagation();
      choose(game.id);
    }
  }

  return (
    <div
      className={styles.grid}
      onClickCapture={onChooseEarly ? (event) => chooseEarly(event, onChooseEarly) : undefined}
    >
      {games.map((game) => (
        <LibraryCard
          key={game.id}
          game={game}
          showScoreLabel={showScoreLabel}
          selected={selectedIds?.has(game.id) ?? false}
          onToggleSelected={onToggleSelected}
        />
      ))}
    </div>
  );
}
