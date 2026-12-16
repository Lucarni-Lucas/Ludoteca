import { getDatabase } from "@/persistence/db";
import { createUserSettingsRepository } from "@/persistence/repository/account/user-settings-repository";
import { createCopyRepository } from "@/persistence/repository/copy/copy-repository";
import { createSubscriptionEndingWriter } from "@/persistence/repository/subscription/subscription-ending-writer";
import { createSubscriptionRepository } from "@/persistence/repository/subscription/subscription-repository";
import { createSubscriptionService, type SubscriptionService } from "@/service/subscription/subscription-service";
import { clock } from "@/shared/clock";

let subscriptionService: SubscriptionService | undefined;

/** Se arma al primer uso para que `next build` no necesite la conexión a la base. */
export function getSubscriptionService(): SubscriptionService {
  subscriptionService ??= createSubscriptionService({
    subscriptionRepo: createSubscriptionRepository(getDatabase()),
    endingWriter: createSubscriptionEndingWriter(getDatabase()),
    copyRepo: createCopyRepository(getDatabase()),
    settingsRepo: createUserSettingsRepository(getDatabase()),
    clock,
  });
  return subscriptionService;
}
