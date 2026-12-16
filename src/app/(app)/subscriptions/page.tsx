import { avatarInitial } from "@/model/account/avatar";
import { requireSessionUser } from "@/security/session";
import { getSubscriptionService } from "@/service/subscription/instance";
import { clock } from "@/shared/clock";

import { SubscriptionsScreen } from "./subscriptions-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel.
export const maxDuration = 20;

export default async function SubscriptionsPage() {
  const user = await requireSessionUser();
  const screen = await getSubscriptionService().getScreen(user.id);

  return <SubscriptionsScreen initial={screen} today={clock.today()} avatarInitial={avatarInitial(user)} />;
}
