import type { NoticeSettings } from "@/model/account/settings";
import { CopyNotSubscriptionError } from "@/model/copy/errors";
import { type AddCopyResult, ownedCopyWarning } from "@/model/copy/owned-warning";
import { GameNotFoundError } from "@/model/game/errors";
import type { LibraryGame } from "@/model/game/library-game";
import { SubscriptionNotActiveError, SubscriptionNotFoundError } from "@/model/subscription/errors";
import { isActive, type Subscription } from "@/model/subscription/subscription";
import type { AddCopyInput } from "@/service/copy/copy-service";

type CopyAddingDependencies = Readonly<{
  copyService: Readonly<{ addCopy(userId: string, gameId: string, input: AddCopyInput): Promise<void> }>;
  gameRepo: Readonly<{ findById(userId: string, gameId: string): Promise<LibraryGame | null> }>;
  settingsRepo: Readonly<{ findNoticeSettings(userId: string): Promise<NoticeSettings> }>;
  subscriptionRepo: Readonly<{ findById(userId: string, id: string): Promise<Subscription | null> }>;
}>;

export type CopyAddingService = Readonly<{
  /** Sin `confirmed` y con el juego ya propio, no guarda y pregunta (spec «Agregar algo que ya tiene»). */
  addCopy(userId: string, gameId: string, input: AddCopyInput, confirmed: boolean): Promise<AddCopyResult>;
}>;

/**
 * Agregar una copia a mano desde la ficha: pregunta antes si el juego ya es propio y vincula la copia a su
 * suscripción. Va aparte de `createCopyService` para no cambiar las dependencias que ya usan sus tests; la importación
 * y la sincronización no pasan por acá, así que no preguntan (`09` design.md §12).
 */
export function createCopyAddingService({
  copyService,
  gameRepo,
  settingsRepo,
  subscriptionRepo,
}: CopyAddingDependencies): CopyAddingService {
  async function assertActiveSubscription(userId: string, id: string): Promise<void> {
    const subscription = await subscriptionRepo.findById(userId, id);

    if (!subscription) {
      throw new SubscriptionNotFoundError();
    }

    if (!isActive(subscription)) {
      throw new SubscriptionNotActiveError();
    }
  }

  return {
    async addCopy(userId, gameId, input, confirmed) {
      // Se lee antes de agregar: una copia propia nueva vuelve a prender «Avisar si está repetido» (`06`).
      const game = await gameRepo.findById(userId, gameId);

      if (!game) {
        throw new GameNotFoundError();
      }

      const settings = await settingsRepo.findNoticeSettings(userId);
      const owned = ownedCopyWarning(game, input.kind, settings.warnBeforeAddingOwned);

      if (owned && !confirmed) {
        return { kind: "needs_confirmation", gameTitle: game.title, owned };
      }

      if (input.subscriptionId) {
        if (input.kind !== "subscription") {
          throw new CopyNotSubscriptionError();
        }

        await assertActiveSubscription(userId, input.subscriptionId);
      }

      await copyService.addCopy(userId, gameId, input);
      return { kind: "added" };
    },
  };
}
