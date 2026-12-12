import { requireSessionUser } from "@/security/session";
import { getPreferencesService } from "@/service/account/instance";

import { AccountScreen } from "./account-screen";

export default async function AccountPage() {
  const user = await requireSessionUser();
  const preferences = await getPreferencesService().getPreferences(user.id);

  return <AccountScreen email={user.email} showScoreLabel={preferences.showScoreLabel} />;
}
