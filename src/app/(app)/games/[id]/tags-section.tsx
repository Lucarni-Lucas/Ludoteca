"use client";

import { TagEditor } from "@/components/game/TagEditor";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";

import { addTagAction, removeTagAction } from "./actions";

type TagsSectionProps = Readonly<{ gameId: string; tags: readonly string[]; usedTags: readonly string[] }>;

/** La etiqueta nueva o quitada se ve enseguida en la lista, que vuelve del servidor. */
export function TagsSection({ gameId, tags, usedTags }: TagsSectionProps) {
  const { canSave } = useConnectivity();
  const add = useServerAction(addTagAction);
  const remove = useServerAction(removeTagAction);

  return (
    <TagEditor
      tags={tags}
      usedTags={usedTags}
      pending={add.pending || remove.pending}
      errorMessage={add.errorMessage ?? remove.errorMessage}
      onAdd={(name) => void add.run(gameId, name)}
      onRemove={(name) => void remove.run(gameId, name)}
      disabled={!canSave}
    />
  );
}
