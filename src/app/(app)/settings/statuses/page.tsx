import { StatusNamesProvider } from "@/components/status/status-names";
import { requireSessionUser } from "@/security/session";
import { getReasonService, getStatusService, getStatusSettingsService } from "@/service/status/instance";

import { ReasonsSection } from "./reasons-section";
import { StatusesScreen } from "./statuses-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel.
export const maxDuration = 20;

export default async function StatusesPage() {
  const user = await requireSessionUser();
  const [groups, reasons, counts] = await Promise.all([
    getStatusService().listGrouped(user.id),
    getReasonService().listReasons(user.id),
    getStatusSettingsService().countGames(user.id),
  ]);

  return (
    <StatusNamesProvider statuses={groups.flatMap(({ statuses }) => statuses)}>
      <StatusesScreen
        groups={groups}
        gameCounts={Object.fromEntries(counts)}
        reasons={<ReasonsSection reasons={reasons} />}
      />
    </StatusNamesProvider>
  );
}
