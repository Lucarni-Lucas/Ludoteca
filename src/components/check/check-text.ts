import { useTranslations } from "next-intl";

import { useCopyText } from "@/components/copy/copy-text";
import { useStatusText } from "@/components/status/status-text";
import { useDateFormat } from "@/i18n/dates";
import type { Copy } from "@/model/copy/copy";
import type { OwnershipVerdict } from "@/model/copy/ownership";
import type { Status } from "@/model/status/status";

const SEPARATOR = " · ";

/** El modelo decide el veredicto y la copia que lo justifica; acá se pone en palabras (`06` design.md §5). */
export function useCheckText() {
  const t = useTranslations("check");
  const copyText = useCopyText();
  const statusText = useStatusText();
  const { monthYear } = useDateFormat();

  function lostNote(copy: Copy): string {
    if (copy.kind === "subscription") {
      return t("notes.lostSubscription", { store: copy.storeName });
    }

    return copy.kind === "family"
      ? t("notes.lostFamily", { store: copy.storeName })
      : t("notes.lostOwn", { store: copy.storeName });
  }

  return {
    verdict: (verdict: OwnershipVerdict): string => t(`verdicts.${verdict.kind}`),

    /** La nota de abajo del veredicto; «Ya lo tenés» no lleva. */
    note(verdict: OwnershipVerdict, status: Pick<Status, "name" | "systemKey">): string | null {
      switch (verdict.kind) {
        case "owned":
          return null;
        case "family":
          return t("notes.family", { store: verdict.copy.storeName });
        case "subscription":
          return t("notes.subscription", { store: verdict.copy.storeName });
        case "lost":
          return lostNote(verdict.copy);
        case "none":
          return t("notes.inLibrary", { status: statusText.name(status) });
      }
    },

    /** «Gratis · may 2020»: el tipo, o el detalle de una copia Otro, y el mes en que se consiguió si se sabe. */
    copyDetail(copy: Copy): string {
      const kind = copy.kind === "other" && copy.kindDetail ? copy.kindDetail : copyText.kind(copy.kind);
      return copy.acquiredOn ? `${kind}${SEPARATOR}${monthYear(copy.acquiredOn)}` : kind;
    },
  };
}
