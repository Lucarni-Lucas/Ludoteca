import { requireSessionUser } from "@/security/session";
import { getReasonService, getStatusService } from "@/service/status/instance";

import { ReasonsSection } from "./reasons-section";
import { StatusesScreen } from "./statuses-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel.
export const maxDuration = 20;

export default async function StatusesPage() {
  const user = await requireSessionUser();
  const [groups, reasons] = await Promise.all([
    getStatusService().listGrouped(user.id),
    getReasonService().listReasons(user.id),
  ]);

  return <StatusesScreen groups={groups} reasons={<ReasonsSection reasons={reasons} />} />;
}
