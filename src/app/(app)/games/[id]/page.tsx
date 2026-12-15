import { notFound } from "next/navigation";
import { z } from "zod";

import { StatusNamesProvider } from "@/components/status/status-names";
import { requireSessionUser } from "@/security/session";
import { getPreferencesService } from "@/service/account/instance";
import { getCopyService } from "@/service/copy/instance";
import { getLibraryService, getTagService } from "@/service/game/instance";
import { getJournalService } from "@/service/journal/instance";
import { getReasonService, getStatusService } from "@/service/status/instance";
import { getSubscriptionService } from "@/service/subscription/instance";
import { clock } from "@/shared/clock";

import { noteAbandonAction } from "./actions";
import { BuySection } from "./buy-section";
import { DuplicateWarningSection } from "./duplicate-warning-section";
import { GameScreen } from "./game-screen";
import { JournalSection } from "./journal-section";
import { RememberGameDetail } from "./remember-game-detail";
import { ReviewSection } from "./review-section";
import { linkCopySubscriptionAction } from "./subscription-actions";
import { TagsSection } from "./tags-section";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel (design.md §17).
export const maxDuration = 20;

type GamePageProps = Readonly<{
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function GamePage({ params, searchParams }: GamePageProps) {
  const user = await requireSessionUser();
  const [{ id }, { copy }] = await Promise.all([params, searchParams]);

  // Un id mal formado es igual que uno inexistente: sin esto, la base rechazaría la consulta con un error.
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const [game, statusGroups, stores, journal, reasons, usedTags, preferences, subscriptions] = await Promise.all([
    getLibraryService().findGame(user.id, id),
    getStatusService().listGrouped(user.id),
    getCopyService().listStores(user.id),
    getJournalService().listForGame(user.id, id),
    getReasonService().listReasons(user.id),
    getTagService().listUsedTags(user.id),
    getPreferencesService().getPreferences(user.id),
    getSubscriptionService().listActiveOptions(user.id),
  ]);

  if (!game) {
    notFound();
  }

  const today = clock.today();

  return (
    <StatusNamesProvider statuses={statusGroups.flatMap(({ statuses }) => statuses)}>
      <RememberGameDetail gameId={game.id} journal={journal} review={game.review ?? null} />
      <GameScreen
        game={game}
        statusGroups={statusGroups}
        stores={stores}
        openCopyDialog={copy === "new"}
        buy={<BuySection game={game} stores={stores} today={today} />}
        duplicateWarning={<DuplicateWarningSection gameId={game.id} warnDuplicate={game.warnDuplicate} />}
        journal={<JournalSection gameId={game.id} entries={journal} today={today} />}
        tags={<TagsSection gameId={game.id} tags={game.tags ?? []} usedTags={usedTags} />}
        review={<ReviewSection gameId={game.id} review={game.review ?? null} />}
        showScoreLabel={preferences.showScoreLabel}
        subscriptionLink={{ subscriptions, link: linkCopySubscriptionAction }}
        abandon={{ reasons, note: noteAbandonAction }}
      />
    </StatusNamesProvider>
  );
}
