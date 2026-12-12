import { ReasonNotFoundError } from "@/model/status/errors";
import { DEFAULT_REASONS, type NewReason, planNewReason, type Reason, validateReasonName } from "@/model/status/reason";

type ReasonServiceDependencies = Readonly<{
  reasonRepo: Readonly<{
    listByUser(userId: string): Promise<readonly Reason[]>;
    hasAny(userId: string): Promise<boolean>;
    insertDefaults(userId: string, defaults: readonly NewReason[]): Promise<void>;
    insert(userId: string, value: NewReason): Promise<Reason>;
    rename(userId: string, reasonId: string, name: string): Promise<void>;
    markRemoved(userId: string, reasonId: string): Promise<void>;
  }>;
}>;

export type ReasonService = Readonly<{
  /** Los vigentes; al primer uso crea los de fábrica. */
  listReasons(userId: string): Promise<readonly Reason[]>;
  add(userId: string, name: string): Promise<Reason>;
  /** `false` si el nombre ya era ese: la pantalla dice que no cambió nada. */
  rename(userId: string, reasonId: string, name: string): Promise<boolean>;
  remove(userId: string, reasonId: string): Promise<void>;
}>;

export function createReasonService({ reasonRepo }: ReasonServiceDependencies): ReasonService {
  /** Al primer uso, como los estados. Quien quitó todos no los recupera: `hasAny` cuenta también los quitados. */
  async function listReasons(userId: string): Promise<readonly Reason[]> {
    const existing = await reasonRepo.listByUser(userId);

    if (existing.length > 0 || (await reasonRepo.hasAny(userId))) {
      return existing;
    }

    await reasonRepo.insertDefaults(userId, DEFAULT_REASONS);
    return reasonRepo.listByUser(userId);
  }

  async function ownReason(userId: string, reasonId: string) {
    const reasons = await listReasons(userId);
    const found = reasons.find((reason) => reason.id === reasonId);

    if (!found) {
      throw new ReasonNotFoundError();
    }

    return { reasons, reason: found };
  }

  return {
    listReasons,

    async add(userId, name) {
      return reasonRepo.insert(userId, planNewReason(await listReasons(userId), name));
    },

    async rename(userId, reasonId, name) {
      const { reasons, reason } = await ownReason(userId, reasonId);
      const valid = validateReasonName(reasons, name, reasonId);

      if (valid === reason.name) {
        return false;
      }

      await reasonRepo.rename(userId, reasonId, valid);
      return true;
    },

    async remove(userId, reasonId) {
      await ownReason(userId, reasonId);
      await reasonRepo.markRemoved(userId, reasonId);
    },
  };
}
