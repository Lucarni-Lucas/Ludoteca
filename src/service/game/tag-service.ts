import { GameNotFoundError } from "@/model/game/errors";
import type { LibraryGame } from "@/model/game/library-game";
import { addTag, removeTag, usedTags } from "@/model/game/tags";

type TagServiceDependencies = Readonly<{
  gameRepo: Readonly<{
    findById(userId: string, gameId: string): Promise<LibraryGame | null>;
    updateTags(userId: string, gameId: string, tags: readonly string[]): Promise<void>;
    listTagLists(userId: string): Promise<readonly (readonly string[])[]>;
  }>;
}>;

export type TagService = Readonly<{
  /** Las que usa el usuario en algún juego, para sugerir. */
  listUsedTags(userId: string): Promise<readonly string[]>;
  addTag(userId: string, gameId: string, name: string): Promise<readonly string[]>;
  removeTag(userId: string, gameId: string, name: string): Promise<readonly string[]>;
}>;

export function createTagService({ gameRepo }: TagServiceDependencies): TagService {
  async function getGame(userId: string, gameId: string): Promise<LibraryGame> {
    const game = await gameRepo.findById(userId, gameId);

    if (!game) {
      throw new GameNotFoundError();
    }

    return game;
  }

  async function listUsedTags(userId: string): Promise<readonly string[]> {
    const lists = await gameRepo.listTagLists(userId);
    return usedTags(lists.map((tags) => ({ tags })));
  }

  return {
    listUsedTags,

    async addTag(userId, gameId, name) {
      const [game, used] = await Promise.all([getGame(userId, gameId), listUsedTags(userId)]);
      const current = game.tags ?? [];
      const tags = addTag(current, used, name);

      if (tags !== current) {
        await gameRepo.updateTags(userId, gameId, tags);
      }

      return tags;
    },

    async removeTag(userId, gameId, name) {
      const game = await getGame(userId, gameId);
      const tags = removeTag(game.tags ?? [], name);
      await gameRepo.updateTags(userId, gameId, tags);
      return tags;
    },
  };
}
