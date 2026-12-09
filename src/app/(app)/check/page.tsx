import { after } from "next/server";

import { avatarInitial } from "@/model/account/avatar";
import { requireSessionUser } from "@/security/session";
import { getAlternativeNamesService, getLibraryService } from "@/service/game/instance";
import { clock } from "@/shared/clock";

import { CheckScreen } from "./check-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel (design.md §17).
export const maxDuration = 20;

type CheckPageProps = Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function CheckPage({ searchParams }: CheckPageProps) {
  const user = await requireSessionUser();
  const [games, params] = await Promise.all([getLibraryService().listLibrary(user.id), searchParams]);
  const query = typeof params.q === "string" ? params.q : "";

  // Después de responder: la página no espera a IGDB, y la próxima búsqueda ya encuentra «GTA V» (`06` design.md §7).
  after(() => getAlternativeNamesService().fillMissing(user.id));

  return (
    <CheckScreen
      // El buscador del encabezado puede traer otro texto estando ya en esta pantalla.
      key={query}
      games={games}
      initialQuery={query}
      avatarInitial={avatarInitial(user)}
      today={clock.today()}
    />
  );
}
