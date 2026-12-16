"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { CopyDialog, type NewCopyValues } from "@/components/copy/CopyDialog";
import { useCopyText } from "@/components/copy/copy-text";
import { CopyList } from "@/components/copy/CopyList";
import { LinkSubscriptionDialog } from "@/components/copy/LinkSubscriptionDialog";
import { LostCopyDialog } from "@/components/copy/LostCopyDialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import controls from "@/components/ui/controls.module.css";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { useDateFormat } from "@/i18n/dates";
import type { Copy, LostReason } from "@/model/copy/copy";
import type { Store } from "@/model/store/store";
import type { SubscriptionOption } from "@/model/subscription/screen";
import type { ActionResult } from "@/shared/action-result";

import { addCopyAction, markCopyLostAction, recoverCopyAction, removeCopyAction } from "./actions";

type CopiesSectionProps = Readonly<{
  gameId: string;
  gameTitle?: string;
  copies: readonly Copy[];
  stores: readonly Store[];
  openAddDialog: boolean;
  subscriptionLink?: SubscriptionLink;
}>;

type LinkCopySubscription = (gameId: string, copyId: string, subscriptionId: string | null) => Promise<ActionResult<void>>;

/** Las suscripciones activas y la acción que vincula una copia a una; la pasa la página (`09` design.md §7). */
export type SubscriptionLink = Readonly<{ subscriptions: readonly SubscriptionOption[]; link: LinkCopySubscription }>;

const NO_LINK: LinkCopySubscription = async () => ({ ok: true, data: undefined });

/** La pregunta antes de agregar: qué copia propia ya tiene y la copia que espera confirmación (`09` design.md §12). */
type PendingCopy = Readonly<{ values: NewCopyValues; owned: Copy }>;

const NO_SUBSCRIPTIONS: readonly SubscriptionOption[] = [];

/** «Ya tenés Hades en Steam (comprado, nov 2021)»: el tipo en minúscula y, si tiene, la fecha. */
function useOwnedText(gameTitle: string) {
  const t = useTranslations("copy.ownedWarning");
  const copyText = useCopyText();
  const { monthYear } = useDateFormat();

  return (owned: Copy) => {
    const kind = copyText.kind(owned.kind).toLocaleLowerCase();
    const detail = owned.acquiredOn ? `${kind}, ${monthYear(owned.acquiredOn)}` : kind;
    return t("description", { title: gameTitle, store: owned.storeName, detail });
  };
}

export function CopiesSection({
  gameId,
  gameTitle = "",
  copies,
  stores,
  openAddDialog,
  subscriptionLink,
}: CopiesSectionProps) {
  const subscriptions = subscriptionLink?.subscriptions ?? NO_SUBSCRIPTIONS;
  const { canSave } = useConnectivity();
  const t = useTranslations("game");
  const [addOpen, setAddOpen] = useState(openAddDialog);
  const [lostCopy, setLostCopy] = useState<Copy | null>(null);
  const [removedCopy, setRemovedCopy] = useState<Copy | null>(null);
  const add = useServerAction(addCopyAction);
  const markLost = useServerAction(markCopyLostAction);
  const recover = useServerAction(recoverCopyAction);
  const remove = useServerAction(removeCopyAction);
  const link = useServerAction(subscriptionLink?.link ?? NO_LINK);
  const tCopy = useTranslations("copy");
  const ownedText = useOwnedText(gameTitle);
  const [pendingCopy, setPendingCopy] = useState<PendingCopy | null>(null);
  const [linkingCopy, setLinkingCopy] = useState<Copy | null>(null);
  const subscriptionNames = new Map(subscriptions.map(({ id, name }) => [id, name]));

  async function saveCopy(values: NewCopyValues, confirmed = false): Promise<void> {
    const result = await add.run(gameId, { ...values, confirmed });

    if (!result.ok) {
      return;
    }

    if (result.data?.kind === "needs_confirmation") {
      setPendingCopy({ values, owned: result.data.owned });
      return;
    }

    setPendingCopy(null);
    setAddOpen(false);
  }

  async function saveLink(copy: Copy, subscriptionId: string | null): Promise<void> {
    const result = await link.run(gameId, copy.id, subscriptionId);

    if (result.ok) {
      setLinkingCopy(null);
    }
  }

  async function saveLost(copy: Copy, reason: LostReason, lostAt: string): Promise<void> {
    const result = await markLost.run(gameId, copy.id, reason, lostAt);

    if (result.ok) {
      setLostCopy(null);
    }
  }

  async function confirmRemoval(copy: Copy): Promise<void> {
    const result = await remove.run(gameId, copy.id);

    if (result.ok) {
      setRemovedCopy(null);
    }
  }

  return (
    <>
      <CopyList
        copies={copies}
        onAdd={() => setAddOpen(true)}
        onMarkLost={setLostCopy}
        onRecover={(copy) => void recover.run(gameId, copy.id)}
        onRemove={setRemovedCopy}
        disabled={!canSave}
        subscriptionNames={subscriptionNames}
        onLinkSubscription={subscriptions.length > 0 ? setLinkingCopy : undefined}
      />
      {recover.errorMessage ? <p className={controls.error}>{recover.errorMessage}</p> : null}

      {addOpen ? (
        <CopyDialog
          open
          onOpenChange={setAddOpen}
          stores={stores}
          pending={add.pending}
          errorMessage={add.errorMessage}
          onSave={(values) => void saveCopy(values)}
          subscriptions={subscriptions}
        />
      ) : null}

      {pendingCopy ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => setPendingCopy(open ? pendingCopy : null)}
          title={tCopy("ownedWarning.title")}
          description={ownedText(pendingCopy.owned)}
          confirmLabel={tCopy("ownedWarning.confirm")}
          tone="primary"
          pending={add.pending}
          errorMessage={add.errorMessage}
          onConfirm={() => void saveCopy(pendingCopy.values, true)}
        />
      ) : null}

      {linkingCopy ? (
        <LinkSubscriptionDialog
          open
          onOpenChange={(open) => setLinkingCopy(open ? linkingCopy : null)}
          subscriptions={subscriptions}
          pending={link.pending}
          errorMessage={link.errorMessage}
          onSave={(subscriptionId) => void saveLink(linkingCopy, subscriptionId)}
        />
      ) : null}

      {lostCopy ? (
        <LostCopyDialog
          open
          onOpenChange={(open) => setLostCopy(open ? lostCopy : null)}
          storeName={lostCopy.storeName}
          pending={markLost.pending}
          errorMessage={markLost.errorMessage}
          onSave={(reason, lostAt) => void saveLost(lostCopy, reason, lostAt)}
        />
      ) : null}

      {removedCopy ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => setRemovedCopy(open ? removedCopy : null)}
          title={t("removeCopy.title")}
          description={t("removeCopy.description", { store: removedCopy.storeName })}
          confirmLabel={t("removeCopy.confirm")}
          pending={remove.pending}
          errorMessage={remove.errorMessage}
          onConfirm={() => void confirmRemoval(removedCopy)}
        />
      ) : null}
    </>
  );
}
