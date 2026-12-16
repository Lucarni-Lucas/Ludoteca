import type { LibraryGame } from "@/model/game/library-game";

import { type Copy, type CopyKind, isOwnCopyKind } from "./copy";
import { ownershipVerdict } from "./ownership";

/**
 * «Antes de agregar algo que ya tenés»: con el interruptor prendido, la copia propia vigente que el juego ya tiene,
 * para preguntar antes de sumar otra. Nada si el juego tiene «Avisar si está repetido» apagado (spec «Juego con el
 * aviso de repetido apagado»), si la copia nueva no es propia o si el juego no tiene ninguna propia.
 */
export function ownedCopyWarning(
  game: Pick<LibraryGame, "copies" | "warnDuplicate">,
  newKind: CopyKind,
  enabled: boolean,
): Copy | null {
  if (!enabled || game.warnDuplicate === false || !isOwnCopyKind(newKind)) {
    return null;
  }

  const verdict = ownershipVerdict(game.copies);
  return verdict.kind === "owned" ? verdict.copy : null;
}

/** Agregar una copia: se agregó, o hay que preguntar antes porque el juego ya es propio (spec «Agregar algo que ya tiene»). */
export type AddCopyResult =
  | Readonly<{ kind: "added" }>
  | Readonly<{ kind: "needs_confirmation"; gameTitle: string; owned: Copy }>;
