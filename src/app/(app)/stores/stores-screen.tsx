"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { LostCopyDialog } from "@/components/copy/LostCopyDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { FamilyPanel } from "@/components/store/FamilyPanel";
import { SteamTile, useFailureText, useNoticeLines } from "@/components/store/SteamTile";
import { type StoreHrefs, StoreGroups } from "@/components/store/StoreGroups";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";
import { useStores } from "@/hooks/use-stores";
import { useToast } from "@/hooks/use-toast";
import type { LostReason } from "@/model/copy/copy";
import type { MissingCopy } from "@/model/store/steam-sync";
import type { StoresView } from "@/service/store/store-service";

import styles from "./page.module.css";

const HREFS: StoreHrefs = {
  add: "/add",
  reimport: (source) => `/import?source=${source}`,
  subscriptions: "/subscriptions",
};
const STEAM_IMPORT_HREF = "/import?source=steam";

type StoresScreenProps = Readonly<{ initial: StoresView; avatarInitial: string }>;

export function StoresScreen({ initial, avatarInitial }: StoresScreenProps) {
  const t = useTranslations("stores");
  const stores = useStores(initial);
  const toast = useToast();
  const failureText = useFailureText();
  const noticeLines = useNoticeLines();
  const [disconnecting, setDisconnecting] = useState(false);
  const [losing, setLosing] = useState<MissingCopy | null>(null);
  const { view } = stores;
  const steamCard = view.overview.synced[0];

  function syncMessage(result: Awaited<ReturnType<typeof stores.sync>>): string {
    if (result.kind === "error") {
      return result.message;
    }

    if (result.kind === "failed") {
      return failureText(result.failure);
    }

    const lines = noticeLines(result);
    return lines.length > 0 ? lines.join(" ") : t("steam.upToDate");
  }

  async function sync() {
    toast.show(syncMessage(await stores.sync()));
  }

  async function disconnect() {
    if (await stores.disconnect()) {
      setDisconnecting(false);
      toast.show(t("disconnect.done"));
    }
  }

  async function markLost(reason: LostReason, lostAt: string) {
    if (losing && (await stores.markLost(losing.copyId, reason, lostAt))) {
      toast.show(t("steam.lostDone", { title: losing.title }));
      setLosing(null);
    }
  }

  async function undo() {
    if (await stores.undoLeaveFamily()) {
      toast.show(t("family.undone"));
    }
  }

  const steamTile =
    steamCard && view.steam ? (
      <SteamTile
        card={steamCard}
        view={view.steam}
        syncing={stores.busy === "sync"}
        busy={stores.busy !== null}
        importHref={STEAM_IMPORT_HREF}
        onSync={() => void sync()}
        onDisconnect={() => {
          stores.clearError();
          setDisconnecting(true);
        }}
        onDismiss={() => void stores.dismissNotice()}
        onMarkLost={(copy) => {
          stores.clearError();
          setLosing(copy);
        }}
      />
    ) : null;

  return (
    <div className={styles.page}>
      <div>
        <PageHeader title={t("title")} avatarInitial={avatarInitial} />
        <p className={styles.description}>{t("description")}</p>
      </div>

      <div className={styles.layout}>
        <div className={styles.groups}>
          <StoreGroups overview={view.overview} steamTile={steamTile} hrefs={HREFS} />
        </div>
        <aside className={styles.aside}>
          <FamilyPanel
            family={view.family}
            leftTitles={stores.leftFamily?.titles ?? null}
            pending={stores.busy === "family"}
            errorMessage={stores.errorMessage}
            onLeave={stores.leaveFamily}
            onUndo={() => void undo()}
          />
        </aside>
      </div>

      <ConfirmDialog
        open={disconnecting}
        onOpenChange={setDisconnecting}
        title={t("disconnect.title")}
        description={t("disconnect.description")}
        confirmLabel={t("disconnect.confirm")}
        pending={stores.busy === "disconnect"}
        errorMessage={stores.errorMessage}
        onConfirm={() => void disconnect()}
      />

      <LostCopyDialog
        open={losing !== null}
        onOpenChange={(open) => setLosing(open ? losing : null)}
        storeName={steamCard?.store.name ?? ""}
        pending={stores.busy === "lost"}
        errorMessage={stores.errorMessage}
        onSave={(reason, lostAt) => void markLost(reason, lostAt)}
      />

      <Toast message={toast.message} onExpire={toast.clear} />
    </div>
  );
}
