import { headers } from "next/headers";
import { Suspense } from "react";

import { LibraryLoading } from "@/components/library/LibraryLoading";
import { StatusNamesProvider } from "@/components/status/status-names";
import { listDuplicates } from "@/model/copy/duplicate";
import { requireSessionUser } from "@/security/session";
import { getPreferencesService } from "@/service/account/instance";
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

  // Un parámetro repetido llega como lista: las etiquetas van una vez por etiqueta (`07` design.md §10).
  for (const [key, value] of Object.entries(params)) {
    for (const item of typeof value === "string" ? [value] : (value ?? [])) {
      search.append(key, item);
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}

/** Lo que el navegador dice que va a hacer con la respuesta: `document` al abrir o recargar, `empty` al navegar en la app. */
const FETCH_DEST_HEADER = "sec-fetch-dest";
const IN_APP_NAVIGATION = "empty";

async function LibraryContents({ searchParams }: LibraryPageProps) {
  const user = await requireSessionUser();
  const [games, statusGroups, params, preferences] = await Promise.all([
    getLibraryService().listLibrary(user.id),
    getStatusService().listGrouped(user.id),
    searchParams,
    getPreferencesService().getPreferences(user.id),
  ]);

  return (
    <StatusNamesProvider statuses={statusGroups.flatMap(({ statuses }) => statuses)}>
      <LibraryScreen
        games={games}
        statusGroups={statusGroups}
        initialSearch={toSearch(params)}
        showScoreLabel={preferences.showScoreLabel}
        // Se calcula acá sobre toda la biblioteca: viaja solo la lista corta, y el aviso no cambia al filtrar.
        notice={<DuplicateNoticeSection duplicates={listDuplicates(games)} />}
      />
    </StatusNamesProvider>
  );
}

/**
 * Navegando desde otra pantalla se ve la carga mientras llegan los juegos. Al abrir o recargar se los espera: el
 * service worker da por lenta la página, y muestra la copia guardada, solo si todavía no llegó nada (`10b1` design.md
 * §9). El armado es el mismo en los dos casos, para que actualizar los datos no vuelva a crear la pantalla.
 */
export default async function LibraryPage(props: LibraryPageProps) {
  await requireSessionUser();
  const inApp = (await headers()).get(FETCH_DEST_HEADER) === IN_APP_NAVIGATION;

  return (
    <Suspense fallback={<LibraryLoading />}>
      {inApp ? <LibraryContents {...props} /> : await LibraryContents(props)}
    </Suspense>
  );
}
