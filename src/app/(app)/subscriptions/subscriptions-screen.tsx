"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { EndedList } from "@/components/subscription/EndedList";
import { LinkGamesDialog } from "@/components/subscription/LinkGamesDialog";
import { PrepaidList } from "@/components/subscription/PrepaidList";
import { ReactivateDialog } from "@/components/subscription/ReactivateDialog";
import { RenewingList } from "@/components/subscription/RenewingList";
import { SubscriptionDialog } from "@/components/subscription/SubscriptionDialog";
import { SubscriptionSummary } from "@/components/subscription/SubscriptionSummary";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PlusIcon } from "@/components/ui/icons";
import { Toast } from "@/components/ui/Toast";
import { useSubscriptions } from "@/hooks/use-subscriptions";
import { useToast } from "@/hooks/use-toast";
import type { SubscriptionEditFormInput, SubscriptionFormInput } from "@/hooks/use-subscription-form";
import type { EndedView, SubscriptionsScreen as Screen } from "@/model/subscription/screen";
import type { Subscription } from "@/model/subscription/subscription";

import styles from "./page.module.css";

const ADD_ICON_SIZE = 16;

/** La ventana de agregar o editar: vacía es agregar una nueva. */
type Editing = Readonly<{ subscription: Subscription | null }>;

type SubscriptionsScreenProps = Readonly<{ initial: Screen; today: string; avatarInitial: string }>;

function gameHref(gameId: string): string {
  return `/games/${gameId}`;
}

export function SubscriptionsScreen({ initial, today, avatarInitial }: SubscriptionsScreenProps) {
  const t = useTranslations("subscriptions");
  const subscriptions = useSubscriptions(initial);
  const toast = useToast();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [ending, setEnding] = useState<Subscription | null>(null);
  const [linking, setLinking] = useState<Subscription | null>(null);
  const [reactivating, setReactivating] = useState<EndedView | null>(null);
  const { view } = subscriptions;
  const nothing = view.renewing.length === 0 && view.prepaid.length === 0 && view.ended.length === 0;
  const canLink = view.linkable.length > 0;

  function open(next: Editing): void {
    subscriptions.clearError();
    setEditing(next);
  }

  async function add(values: SubscriptionFormInput) {
    if (await subscriptions.add(values)) {
      setEditing(null);
      toast.show(t("dialog.added", { name: values.name.trim() }));
    }
  }

  async function edit(id: string, values: SubscriptionEditFormInput) {
    if (await subscriptions.edit(id, values)) {
      setEditing(null);
      toast.show(t("dialog.saved", { name: values.name.trim() }));
    }
  }

  async function setPrice(id: string, price: string) {
    toast.show((await subscriptions.setPrice(id, price)) ?? t("renewing.priceSaved"));
  }

  async function end() {
    if (ending && (await subscriptions.end(ending.id))) {
      toast.show(t("end.done", { name: ending.name }));
      setEnding(null);
      setEditing(null);
    }
  }

  async function reactivate(target: EndedView, expiresOn: string | null) {
    if (await subscriptions.reactivate(target.subscription.id, expiresOn)) {
      toast.show(t("reactivate.done", { name: target.subscription.name }));
      setReactivating(null);
    }
  }

  async function link(copyIds: readonly string[]) {
    if (!linking) {
      return;
    }

    const linked = await subscriptions.link(linking.id, copyIds);

    if (linked !== null) {
      toast.show(t("link.done", { count: linked, name: linking.name }));
      setLinking(null);
    }
  }

  function startReactivating(target: EndedView): void {
    subscriptions.clearError();

    if (target.subscription.kind === "renewing") {
      void reactivate(target, null);
      return;
    }

    setReactivating(target);
  }

  const linkedGames = ending ? [...view.renewing, ...view.prepaid].find((item) => item.subscription.id === ending.id)?.games.length ?? 0 : 0;

  return (
    <div className={styles.page}>
      <div>
        <PageHeader
          title={t("title")}
          avatarInitial={avatarInitial}
          actions={
            <button type="button" className={styles.add} aria-label={t("add")} onClick={() => open({ subscription: null })}>
              <PlusIcon size={ADD_ICON_SIZE} />
              <span className={styles.addLabel} aria-hidden="true">
                {t("add")}
              </span>
            </button>
          }
        />
        <p className={styles.description}>{t("description")}</p>
      </div>

      <SubscriptionSummary
        totals={view.totals}
        nextCharge={view.nextCharge}
        nextExpiry={view.nextExpiry}
        expirySoon={view.nextExpirySoon}
        chargeNoticeDays={view.chargeNoticeDays}
        today={today}
      />

      {nothing ? <p className={styles.empty}>{t("empty")}</p> : null}

      <div className={styles.layout}>
        <div className={styles.main}>
          <RenewingList
            views={view.renewing}
            canLink={canLink}
            today={today}
            gameHref={gameHref}
            onPriceChange={(id, price) => void setPrice(id, price)}
            onLink={({ subscription }) => setLinking(subscription)}
            onEdit={({ subscription }) => open({ subscription })}
          />
          <PrepaidList
            views={view.prepaid}
            canLink={canLink}
            today={today}
            gameHref={gameHref}
            onLink={({ subscription }) => setLinking(subscription)}
            onEdit={({ subscription }) => open({ subscription })}
          />
        </div>
        {view.ended.length > 0 ? (
          <aside className={styles.aside}>
            <EndedList views={view.ended} busy={subscriptions.busy === "reactivate"} onReactivate={startReactivating} />
          </aside>
        ) : null}
      </div>

      {editing ? (
        <SubscriptionDialog
          open
          onOpenChange={(isOpen) => setEditing(isOpen ? editing : null)}
          subscription={editing.subscription}
          today={today}
          pending={subscriptions.busy === "save"}
          errorMessage={subscriptions.errorMessage}
          onAdd={(values) => void add(values)}
          onEdit={(id, values) => void edit(id, values)}
          onEnd={(subscription) => {
            subscriptions.clearError();
            setEnding(subscription);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={ending !== null}
        onOpenChange={(isOpen) => setEnding(isOpen ? ending : null)}
        title={t("end.title", { name: ending?.name ?? "" })}
        description={t("end.description", { count: linkedGames })}
        confirmLabel={t("end.confirm")}
        pending={subscriptions.busy === "end"}
        errorMessage={subscriptions.errorMessage}
        onConfirm={() => void end()}
      />

      {linking ? (
        <LinkGamesDialog
          open
          onOpenChange={(isOpen) => setLinking(isOpen ? linking : null)}
          subscriptionName={linking.name}
          copies={view.linkable}
          pending={subscriptions.busy === "link"}
          errorMessage={subscriptions.errorMessage}
          onLink={(copyIds) => void link(copyIds)}
        />
      ) : null}

      {reactivating ? (
        <ReactivateDialog
          open
          onOpenChange={(isOpen) => setReactivating(isOpen ? reactivating : null)}
          subscriptionName={reactivating.subscription.name}
          today={today}
          pending={subscriptions.busy === "reactivate"}
          errorMessage={subscriptions.errorMessage}
          onReactivate={(expiresOn) => void reactivate(reactivating, expiresOn)}
        />
      ) : null}

      <Toast message={toast.message} onExpire={toast.clear} />
    </div>
  );
}
