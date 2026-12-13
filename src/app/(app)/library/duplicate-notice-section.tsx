"use client";

import { useTranslations } from "next-intl";

import { DuplicateNotice } from "@/components/library/DuplicateNotice";
import { Toast } from "@/components/ui/Toast";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { useToast } from "@/hooks/use-toast";
import type { DuplicateGame } from "@/model/copy/duplicate";

import { stopDuplicateWarningAction } from "./duplicate-actions";

type DuplicateNoticeSectionProps = Readonly<{ duplicates: readonly DuplicateGame[] }>;

/** Los duplicados se calculan en el servidor sobre toda la biblioteca: el aviso no cambia al filtrar. */
export function DuplicateNoticeSection({ duplicates }: DuplicateNoticeSectionProps) {
  const t = useTranslations("library.duplicates");
  const { canSave } = useConnectivity();
  const stop = useServerAction(stopDuplicateWarningAction);
  const toast = useToast();

  async function stopWarning(games: readonly DuplicateGame[]): Promise<void> {
    const result = await stop.run(games.map((game) => game.id));

    if (result.ok) {
      toast.show(games.length === 1 ? t("stopped", { title: games[0].title }) : t("stoppedMany", { count: games.length }));
    }
  }

  return (
    <>
      <DuplicateNotice
        duplicates={duplicates}
        pending={stop.pending}
        errorMessage={stop.errorMessage}
        onStop={(games) => void stopWarning(games)}
        disabled={!canSave}
      />
      <Toast message={toast.message} onExpire={toast.clear} />
    </>
  );
}
