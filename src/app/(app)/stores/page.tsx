import { avatarInitial } from "@/model/account/avatar";
import { requireSessionUser } from "@/security/session";
import { getStoreService } from "@/service/store/instance";

import { StoresScreen } from "./stores-screen";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel.
export const maxDuration = 20;

export default async function StoresPage() {
  const user = await requireSessionUser();
  const view = await getStoreService().getStoresView(user.id);

  return <StoresScreen initial={view} avatarInitial={avatarInitial(user)} />;
}
