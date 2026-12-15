import { requireSessionUser } from "@/security/session";
import { getNoticeSettingsService } from "@/service/account/instance";
import { getPushService } from "@/service/notification/instance";

import { NoticesScreen } from "./notices-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel.
export const maxDuration = 20;

/** Ajustes › Avisos (`09` design.md §13): este dispositivo, cuándo te avisamos y qué te avisamos. */
export default async function NoticesPage() {
  const user = await requireSessionUser();
  const [settings, status] = await Promise.all([getNoticeSettingsService().getNoticeSettings(user.id), getPushService().getStatus(user.id)]);

  return <NoticesScreen settings={settings} publicKey={status.publicKey} deviceCount={status.deviceCount} />;
}
