import { useTranslations } from "next-intl";

import { InfoNote } from "@/components/ui/InfoNote";
import controls from "@/components/ui/controls.module.css";
import { CopiesIcon } from "@/components/ui/icons";
import { type Copy, type CopySummary, isLost, summarizeCopies } from "@/model/copy/copy";

import styles from "./CardCopies.module.css";
import { useCopyText } from "./copy-text";

const COPIES_ICON_SIZE = 15;
/** Arriba y alineada a la izquierda (PC-Copias.html): debajo está la tarjeta siguiente. */
const PLACEMENT = { gap: 10, align: "edge", side: "above" } as const;

type CardCopiesProps = Readonly<{ title: string; copies: readonly Copy[] }>;

/** En un renglón, cómo tenés el juego; al tocarlo o pasar el mouse, cada copia (`10b1` design.md §6). */
export function CardCopies({ title, copies }: CardCopiesProps) {
  const t = useTranslations("library.card");
  const tCopy = useTranslations("copy");
  const copyText = useCopyText();

  function summaryText(summary: CopySummary): string {
    switch (summary.type) {
      case "none":
        return t("noCopies");
      case "lost":
        return t("allLost");
      case "store":
        return summary.store;
      case "count":
        return t("copies", { count: summary.count });
    }
  }

  const summary = summaryText(summarizeCopies(copies));
  const line = (
    <>
      <CopiesIcon size={COPIES_ICON_SIZE} />
      <span className={styles.text}>{summary}</span>
    </>
  );

  if (copies.length === 0) {
    return <span className={styles.summary}>{line}</span>;
  }

  return (
    <InfoNote
      label={t("copiesInfo", { summary, title })}
      mark={line}
      buttonClassName={styles.button}
      markClassName={styles.summary}
      placement={PLACEMENT}
    >
      <ul className={styles.list}>
        {copies.map((copy) => (
          <li key={copy.id} className={styles.copy} data-lost={isLost(copy) ? "true" : undefined}>
            <span className={styles.store}>{copy.storeName}</span>
            <span className={controls.visuallyHidden}>{" · "}</span>
            <span className={styles.kind}>{copyText.kindOrDetail(copy)}</span>
            {/* Lo tachado no lo lee un lector de pantalla. */}
            {isLost(copy) ? <span className={controls.visuallyHidden}>{` · ${tCopy("noLonger")}`}</span> : null}
          </li>
        ))}
      </ul>
    </InfoNote>
  );
}
