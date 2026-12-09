import { avatarInitial } from "@/model/account/avatar";
import { listDuplicates } from "@/model/copy/duplicate";
import { requireSessionUser } from "@/security/session";
import { getLibraryService } from "@/service/game/instance";
import { getStatusService } from "@/service/status/instance";

import { DuplicateNoticeSection } from "./duplicate-notice-section";
import { LibraryScreen } from "./library-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel (design.md §17).
export const maxDuration = 20;

type LibraryPageProps = Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

function toSearch(params: Awaited<LibraryPageProps["searchParams"]>): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") {
      search.set(key, value);
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const user = await requireSessionUser();
  const [games, statusGroups, params] = await Promise.all([
    getLibraryService().listLibrary(user.id),
    getStatusService().listGrouped(user.id),
    searchParams,
  ]);

  return (
    <LibraryScreen
      games={games}
      statusGroups={statusGroups}
      avatarInitial={avatarInitial(user)}
      initialSearch={toSearch(params)}
      // Se calcula acá sobre toda la biblioteca: viaja solo la lista corta, y el aviso no cambia al filtrar.
      notice={<DuplicateNoticeSection duplicates={listDuplicates(games)} />}
    />
  );
}
