import { getDatabase } from "@/persistence/db";
import { createGameRepository } from "@/persistence/repository/game/game-repository";
import { createReasonRepository } from "@/persistence/repository/status/reason-repository";
import { createStatusRepository } from "@/persistence/repository/status/status-repository";
import { createReasonService, type ReasonService } from "@/service/status/reason-service";
import { createStatusService, type StatusService } from "@/service/status/status-service";
import { createStatusSettingsService, type StatusSettingsService } from "@/service/status/status-settings-service";
import { clock } from "@/shared/clock";

let statusService: StatusService | undefined;
let statusSettingsService: StatusSettingsService | undefined;

export function getStatusService(): StatusService {
  statusService ??= createStatusService({ statusRepo: createStatusRepository(getDatabase()) });
  return statusService;
}

export function getStatusSettingsService(): StatusSettingsService {
  statusSettingsService ??= createStatusSettingsService({
    statusRepo: createStatusRepository(getDatabase()),
    gameRepo: createGameRepository(getDatabase()),
    clock,
  });
  return statusSettingsService;
}

let reasonService: ReasonService | undefined;

export function getReasonService(): ReasonService {
  reasonService ??= createReasonService({ reasonRepo: createReasonRepository(getDatabase()) });
  return reasonService;
}
