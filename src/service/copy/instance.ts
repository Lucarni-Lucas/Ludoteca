import { getDatabase } from "@/persistence/db";
import { createUserSettingsRepository } from "@/persistence/repository/account/user-settings-repository";
import { createCopyRepository } from "@/persistence/repository/copy/copy-repository";
import { createGameRepository } from "@/persistence/repository/game/game-repository";
import { createStoreRepository } from "@/persistence/repository/store/store-repository";
import { createSubscriptionRepository } from "@/persistence/repository/subscription/subscription-repository";
import { type CopyAddingService, createCopyAddingService } from "@/service/copy/copy-adding-service";
import { type CopyService, createCopyService } from "@/service/copy/copy-service";
import { createStoreResolver } from "@/service/copy/store-resolver";
import { clock } from "@/shared/clock";

let copyService: CopyService | undefined;
let copyAddingService: CopyAddingService | undefined;

export function getCopyService(): CopyService {
  if (!copyService) {
    const storeRepo = createStoreRepository(getDatabase());

    copyService = createCopyService({
      gameRepo: createGameRepository(getDatabase()),
      copyRepo: createCopyRepository(getDatabase()),
      storeRepo,
      storeResolver: createStoreResolver(storeRepo),
      clock,
    });
  }

  return copyService;
}

/** Agregar una copia a mano desde la ficha, con la pregunta de «Antes de agregar algo que ya tenés» (`09`). */
export function getCopyAddingService(): CopyAddingService {
  copyAddingService ??= createCopyAddingService({
    copyService: getCopyService(),
    gameRepo: createGameRepository(getDatabase()),
    settingsRepo: createUserSettingsRepository(getDatabase()),
    subscriptionRepo: createSubscriptionRepository(getDatabase()),
  });
  return copyAddingService;
}
