import { after } from "next/server";
import { z } from "zod";

import { requireSessionUser } from "@/security/session";
import { getAlternativeNamesService, getLibraryService } from "@/service/game/instance";
import { clock } from "@/shared/clock";

import { CheckScreen } from "./check-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel (design.md §17).
export const maxDuration = 20;

// Un parámetro repetido llega como lista: se ignora. `focus=search` lo pone la lupa de la barra (10a design.md §5).
const checkParamsSchema = z.object({
  q: z.string().optional().catch(undefined),
  focus: z.literal("search").optional().catch(undefined),
});

type CheckPageProps = Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function CheckPage({ searchParams }: CheckPageProps) {
  const user = await requireSessionUser();
  const [games, params] = await Promise.all([getLibraryService().listLibrary(user.id), searchParams]);
  const { q: query = "", focus } = checkParamsSchema.parse(params);

  // Después de responder: la página no espera a IGDB, y la próxima búsqueda ya encuentra «GTA V» (`06` design.md §7).
  after(() => getAlternativeNamesService().fillMissing(user.id));

  return (
    <CheckScreen
      // El buscador del encabezado puede traer otro texto estando ya en esta pantalla.
      key={query}
      games={games}
      initialQuery={query}
      focusSearch={focus === "search"}
      today={clock.today()}
    />
  );
}
