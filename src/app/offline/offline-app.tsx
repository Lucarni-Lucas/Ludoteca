"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { NextIntlClientProvider, useTranslations } from "next-intl";

import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { StatusNamesProvider } from "@/components/status/status-names";
import type { OfflineStore } from "@/device/offline-store";
import { ConnectivityProvider } from "@/hooks/use-connectivity";
import { useOfflineNavigation } from "@/hooks/use-offline-navigation";
import { type ReconnectProbeDeps, useReconnectProbe } from "@/hooks/use-reconnect-probe";
import { useSavedGameDetail, useSavedSnapshot } from "@/hooks/use-saved-snapshot";
import { MESSAGES } from "@/i18n/messages";
import { listDuplicates } from "@/model/copy/duplicate";
import { type OfflineMode, offlineScreenOf } from "@/model/device/offline-screen";
import type { OfflineSnapshot } from "@/model/device/snapshot";
import { APP_TIME_ZONE, clock } from "@/shared/clock";

import { ShellFrame } from "../(app)/app-shell";
import { CheckScreen } from "../(app)/check/check-screen";
import { BuySection } from "../(app)/games/[id]/buy-section";
import { DuplicateWarningSection } from "../(app)/games/[id]/duplicate-warning-section";
import { GameScreen } from "../(app)/games/[id]/game-screen";
import { JournalSection } from "../(app)/games/[id]/journal-section";
import GameNotFound from "../(app)/games/[id]/not-found";
import { ReviewSection } from "../(app)/games/[id]/review-section";
import { TagsSection } from "../(app)/games/[id]/tags-section";
import { DuplicateNoticeSection } from "../(app)/library/duplicate-notice-section";
import { LibraryScreen } from "../(app)/library/library-screen";
import styles from "./offline.module.css";

type OfflineAppProps = Readonly<{
  /** Para los tests; en el navegador, la de IndexedDB y el pedido de prueba de verdad. */
  store?: OfflineStore;
  reconnect?: Partial<ReconnectProbeDeps>;
}>;

type ScreenProps = Readonly<{ snapshot: OfflineSnapshot; store?: OfflineStore }>;

/** Sin conexión no se guarda nada: estas listas solo alimentan ventanas que quedan deshabilitadas. */
const NO_STORES = [] as const;
const NO_USED_TAGS = [] as const;

function DetailMissing() {
  const t = useTranslations("offline");
  return <p className={styles.notice}>{t("detailMissing")}</p>;
}

/** Lo que está en la biblioteca sale de la copia; el diario y la reseña, de la ficha guardada (`08` design.md §7). */
function OfflineGame({ snapshot, store, gameId }: ScreenProps & Readonly<{ gameId: string }>) {
  const detail = useSavedGameDetail(gameId, store);
  const game = snapshot.games.find((candidate) => candidate.id === gameId);

  if (!game) {
    return <GameNotFound />;
  }

  const today = clock.today();
  const saved = detail.status === "ready" ? detail.value : null;
  const journal = saved ? <JournalSection gameId={game.id} entries={saved.journal} today={today} /> : <DetailMissing />;

  return (
    <GameScreen
      game={game}
      statusGroups={snapshot.statusGroups}
      stores={NO_STORES}
      openCopyDialog={false}
      buy={<BuySection game={game} stores={NO_STORES} today={today} />}
      duplicateWarning={<DuplicateWarningSection gameId={game.id} warnDuplicate={game.warnDuplicate} />}
      // Hasta que IndexedDB responde no se muestra ni el diario ni el aviso: así no parpadea.
      journal={detail.status === "ready" ? journal : undefined}
      tags={<TagsSection gameId={game.id} tags={game.tags ?? []} usedTags={NO_USED_TAGS} />}
      review={saved ? <ReviewSection gameId={game.id} review={saved.review} /> : undefined}
      showScoreLabel={snapshot.showScoreLabel}
    />
  );
}

/** La misma pantalla que pinta el servidor, con los mismos props, sacados de la copia (`08` design.md §5). */
function OfflineScreen({ snapshot, store }: ScreenProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const screen = offlineScreenOf(pathname);
  const search = params.toString();

  switch (screen.kind) {
    case "library":
      return (
        <LibraryScreen
          games={snapshot.games}
          statusGroups={snapshot.statusGroups}
          avatarInitial={snapshot.avatarInitial}
          initialSearch={search ? `?${search}` : ""}
          showScoreLabel={snapshot.showScoreLabel}
          notice={<DuplicateNoticeSection duplicates={listDuplicates(snapshot.games)} />}
        />
      );
    case "check": {
      const query = params.get("q") ?? "";
      return (
        <CheckScreen
          key={query}
          games={snapshot.games}
          initialQuery={query}
          avatarInitial={snapshot.avatarInitial}
          today={clock.today()}
        />
      );
    }
    case "game":
      return <OfflineGame key={screen.gameId} snapshot={snapshot} store={store} gameId={screen.gameId} />;
    case "notFound":
      return <GameNotFound />;
    case "needsConnection":
      // El marco muestra el panel «necesita conexión» en su lugar.
      return null;
  }
}

function NoOfflineData({ mode }: Readonly<{ mode: OfflineMode }>) {
  const t = useTranslations("offline");

  return (
    <>
      <OfflineBanner mode={mode} age={null} />
      <main className={styles.empty}>
        <p className={styles.notice}>{t("noData")}</p>
      </main>
    </>
  );
}

/**
 * Lo que sirve el service worker cuando una pantalla no llega (`08` design.md §5): la biblioteca, «¿Lo tengo?» y
 * las fichas con la copia del dispositivo, en el idioma guardado en ella.
 */
export function OfflineApp({ store, reconnect }: OfflineAppProps) {
  const saved = useSavedSnapshot(store);
  const mode = useReconnectProbe(reconnect);
  useOfflineNavigation();

  if (saved.status === "loading") {
    return null;
  }

  const snapshot = saved.value;

  if (!snapshot) {
    return <NoOfflineData mode={mode} />;
  }

  // El HTML de /offline se guardó con el idioma de cuando se instaló: manda el de la copia, que es el de ahora.
  return (
    <NextIntlClientProvider locale={snapshot.locale} messages={MESSAGES[snapshot.locale]} timeZone={APP_TIME_ZONE}>
      <ConnectivityProvider savedAt={snapshot.savedAt} mode={mode}>
        <StatusNamesProvider statuses={snapshot.statusGroups.flatMap(({ statuses }) => statuses)}>
          <ShellFrame avatarInitial={snapshot.avatarInitial}>
            <OfflineScreen snapshot={snapshot} store={store} />
          </ShellFrame>
        </StatusNamesProvider>
      </ConnectivityProvider>
    </NextIntlClientProvider>
  );
}
