import { GameNotFoundError } from "@/model/game/errors";
import type { LibraryGame } from "@/model/game/library-game";
import { type NewPriceSeen, type PriceSeenDetails, validatePriceSeen } from "@/model/game/price-seen";
import type { StoreChoice, StoreResolver } from "@/service/copy/store-resolver";

export type PriceSeenInput = PriceSeenDetails & Readonly<{ store: StoreChoice }>;

type PriceSeenServiceDependencies = Readonly<{
  gameRepo: Readonly<{ findById(userId: string, gameId: string): Promise<LibraryGame | null> }>;
  priceSeenRepo: Readonly<{
    add(userId: string, gameId: string, value: NewPriceSeen): Promise<void>;
    update(userId: string, priceSeenId: string, value: NewPriceSeen): Promise<void>;
    remove(userId: string, priceSeenId: string): Promise<void>;
  }>;
  storeResolver: StoreResolver;
  clock: Readonly<{ today(): string }>;
}>;

export type PriceSeenService = Readonly<{
  add(userId: string, gameId: string, input: PriceSeenInput): Promise<void>;
  update(userId: string, priceSeenId: string, input: PriceSeenInput): Promise<void>;
  remove(userId: string, priceSeenId: string): Promise<void>;
}>;

export function createPriceSeenService({
  gameRepo,
  priceSeenRepo,
  storeResolver,
  clock,
}: PriceSeenServiceDependencies): PriceSeenService {
  /** Valida antes de resolver la tienda: una tienda «Otra» no queda creada si lo anotado no se guarda. */
  async function toNewPriceSeen(userId: string, input: PriceSeenInput): Promise<NewPriceSeen> {
    const valid = validatePriceSeen(input, clock.today());
    const store = await storeResolver.resolve(userId, input.store);
    return { ...valid, storeId: store.id };
  }

  return {
    async add(userId, gameId, input) {
      if (!(await gameRepo.findById(userId, gameId))) {
        throw new GameNotFoundError();
      }

      await priceSeenRepo.add(userId, gameId, await toNewPriceSeen(userId, input));
    },

    async update(userId, priceSeenId, input) {
      await priceSeenRepo.update(userId, priceSeenId, await toNewPriceSeen(userId, input));
    },

    remove(userId, priceSeenId) {
      return priceSeenRepo.remove(userId, priceSeenId);
    },
  };
}
