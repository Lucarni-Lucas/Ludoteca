import { StatusNamesProvider } from "@/components/status/status-names";
import { requireSessionUser } from "@/security/session";
import { getCopyService } from "@/service/copy/instance";
import { getStatusService } from "@/service/status/instance";

import { AddGameScreen } from "./add-game-screen";
import { type AddSearchParams, startsWithCopy, textParam } from "./add-params";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel (design.md §17).
export const maxDuration = 20;

export default async function AddGamePage({ searchParams }: Readonly<{ searchParams: AddSearchParams }>) {
  const user = await requireSessionUser();
  const [stores, statusGroups, params] = await Promise.all([
    getCopyService().listStores(user.id),
    getStatusService().listGrouped(user.id),
    searchParams,
  ]);

  return (
    <StatusNamesProvider statuses={statusGroups.flatMap(({ statuses }) => statuses)}>
      <AddGameScreen
        stores={stores}
        statusGroups={statusGroups}
        initialQuery={textParam(params, "q")}
        startWithCopy={startsWithCopy(params)}
      />
    </StatusNamesProvider>
  );
}
