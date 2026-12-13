"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { PriceSeenDialog } from "@/components/game/PriceSeenDialog";
import { PriceSeenList } from "@/components/game/PriceSeenList";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { useToast } from "@/hooks/use-toast";
import type { PriceSeenFormValues } from "@/hooks/use-price-seen-form";
import { isOwned } from "@/model/copy/ownership";
import type { LibraryGame } from "@/model/game/library-game";
import type { PriceSeen } from "@/model/game/price-seen";
import type { Store } from "@/model/store/store";

import { addPriceSeenAction, removePriceSeenAction, updatePriceSeenAction } from "./buy-actions";

type BuySectionProps = Readonly<{
  game: Pick<LibraryGame, "id" | "copies" | "pricesSeen">;
  stores: readonly Store[];
  today: string;
}>;

/** Lo que se está editando: algo nuevo o lo anotado elegido. */
type Editing = Readonly<{ seen: PriceSeen | null }>;

/**
 * Solo en los juegos sin copias propias vigentes. Lo anotado queda guardado aunque el juego pase a ser tuyo:
 * si perdés la copia, vuelve (`06` design.md §11).
 */
export function BuySection({ game, stores, today }: BuySectionProps) {
  const { canSave } = useConnectivity();
  const t = useTranslations("game.buy");
  const add = useServerAction(addPriceSeenAction);
  const update = useServerAction(updatePriceSeenAction);
  const remove = useServerAction(removePriceSeenAction);
  const toast = useToast();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<PriceSeen | null>(null);
  const save = editing?.seen ? update : add;

  if (isOwned(game.copies)) {
    return null;
  }

  async function saveSeen(values: PriceSeenFormValues): Promise<void> {
    const result = editing?.seen
      ? await update.run(game.id, editing.seen.id, values)
      : await add.run(game.id, values);

    if (result.ok) {
      setEditing(null);
      toast.show(t("saved"));
    }
  }

  async function removeSeen(seen: PriceSeen): Promise<void> {
    const result = await remove.run(game.id, seen.id);

    if (result.ok) {
      setRemoving(null);
      toast.show(t("removed"));
    }
  }

  function openDialog(seen: PriceSeen | null): void {
    add.clearError();
    update.clearError();
    setEditing({ seen });
  }

  return (
    <>
      <PriceSeenList
        prices={game.pricesSeen ?? []}
        today={today}
        onAdd={() => openDialog(null)}
        onEdit={openDialog}
        onRemove={setRemoving}
        disabled={!canSave}
      />

      {editing ? (
        <PriceSeenDialog
          // Cada apertura arranca con lo anotado elegido, sin lo que quedó de la anterior.
          key={editing.seen?.id ?? "nuevo"}
          open
          onOpenChange={(open) => setEditing(open ? editing : null)}
          seen={editing.seen}
          stores={stores}
          today={today}
          pending={save.pending}
          errorMessage={save.errorMessage}
          onSave={(values) => void saveSeen(values)}
        />
      ) : null}

      {removing ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => setRemoving(open ? removing : null)}
          title={t("removeTitle")}
          description={t("removeDescription", { store: removing.storeName })}
          confirmLabel={t("remove")}
          pending={remove.pending}
          errorMessage={remove.errorMessage}
          onConfirm={() => void removeSeen(removing)}
        />
      ) : null}

      <Toast message={toast.message} onExpire={toast.clear} />
    </>
  );
}
