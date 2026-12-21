import { useTranslations } from "next-intl";

import { useJournalText } from "@/components/journal/journal-text";
import { InfoIcon } from "@/components/ui/icons";
import type { Abandonment } from "@/model/game/library-game";

import { CardNote } from "./CardNote";

const INFO_ICON_SIZE = 14;

type AbandonNoteProps = Readonly<{ title: string; abandonment: Abandonment }>;

/** El «i» de un juego abandonado con motivos (`07` design.md §8). */
export function AbandonNote({ title, abandonment }: AbandonNoteProps) {
  const t = useTranslations("library.card");
  const text = useJournalText();

  return (
    <CardNote label={t("abandonInfo", { title })} icon={<InfoIcon size={INFO_ICON_SIZE} />}>
      {text.reasons(abandonment.reasons)}
    </CardNote>
  );
}
