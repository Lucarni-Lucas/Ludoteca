import { createSteamAdapter } from "@/adapter/steam/steam-adapter";
import { findSteamEnv } from "@/config/env";
import { getDatabase } from "@/persistence/db";
import { createCopyRepository } from "@/persistence/repository/copy/copy-repository";
import { createImportRepository } from "@/persistence/repository/import/import-repository";
import { createSteamSyncWriter } from "@/persistence/repository/store/steam-sync-writer";
import { createStoreConnectionRepository } from "@/persistence/repository/store/store-connection-repository";
import { createStoreRepository } from "@/persistence/repository/store/store-repository";
import { getIgdbAdapter } from "@/service/game/instance";
import { getStatusService } from "@/service/status/instance";
import { createSteamSyncService, type SteamSyncService } from "@/service/store/steam-sync-service";
import { createStoreService, type StoreService } from "@/service/store/store-service";
import { clock } from "@/shared/clock";

let storeService: StoreService | undefined;
let steamSyncService: SteamSyncService | undefined;

export function getStoreService(): StoreService {
  if (!storeService) {
    const db = getDatabase();

    storeService = createStoreService({
      stores: createStoreRepository(db),
      copies: createCopyRepository(db),
      connections: createStoreConnectionRepository(db),
      syncWriter: createSteamSyncWriter(db),
      imports: createImportRepository(db),
      clock,
    });
  }

  return storeService;
}

export function getSteamSyncService(): SteamSyncService {
  if (!steamSyncService) {
    const db = getDatabase();

    steamSyncService = createSteamSyncService({
      connections: createStoreConnectionRepository(db),
      writer: createSteamSyncWriter(db),
      stores: createStoreRepository(db),
      steam: createSteamAdapter({ getEnv: findSteamEnv }),
      // Un solo adapter de IGDB para todo el proceso: la espera entre pedidos vale para todos.
      igdb: getIgdbAdapter(),
      statusService: getStatusService(),
      clock,
    });
  }

  return steamSyncService;
}
