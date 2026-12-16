import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import { HELP } from "@/components/ui/help-texts";
import { HelpTip } from "@/components/ui/HelpTip";
import { PlusIcon } from "@/components/ui/icons";
import { useDateFormat } from "@/i18n/dates";
import { type Copy, isLost } from "@/model/copy/copy";

import { useCopyText } from "./copy-text";
import styles from "./CopyList.module.css";

const PLUS_ICON_SIZE = 15;
const STORE_MARK_LENGTH = 3;

type CopyListProps = Readonly<{
  copies: readonly Copy[];
  onAdd: () => void;
  onMarkLost: (copy: Copy) => void;
  onRecover: (copy: Copy) => void;
  onRemove: (copy: Copy) => void;
  /** Sin conexión: las copias se ven, pero no se cambian. */
  disabled?: boolean;
  /** El nombre de cada suscripción, para decir de cuál es una copia Suscripción (`09` design.md §7). */
  subscriptionNames?: ReadonlyMap<string, string>;
  /** Sin esto, la copia Suscripción no ofrece «Vincular» ni «Cambiar». */
  onLinkSubscription?: (copy: Copy) => void;
}>;

function SubscriptionLink({
  copy,
  names,
  disabled,
  onLink,
}: Readonly<{ copy: Copy; names: ReadonlyMap<string, string>; disabled: boolean; onLink?: (copy: Copy) => void }>) {
  const t = useTranslations("copy.subscription");
  const name = copy.subscriptionId ? names.get(copy.subscriptionId) : undefined;

  return (
    <p className={styles.detail}>
      {name ? t("linked", { name }) : t("unlinked")}
      {onLink ? (
        <>
          {" "}
          <button
            type="button"
            disabled={disabled}
            className={controls.ghost}
            aria-label={t("linkLabel", { store: copy.storeName })}
            onClick={() => onLink(copy)}
          >
            {name ? t("change") : t("link")}
          </button>
        </>
      ) : null}
    </p>
  );
}

function CopyDetail({ copy }: Readonly<{ copy: Copy }>) {
  const copyText = useCopyText();
  const { monthYear } = useDateFormat();
  const label = copyText.detailLabel(copy);
  const date = copy.acquiredOn ? ` · ${monthYear(copy.acquiredOn)}` : "";
  const lost = isLost(copy);

  return (
    <>
      <p className={lost ? styles.lostDetail : styles.detail}>
        {label}
        {date}
      </p>
      {lost && copy.lostReason ? <p className={styles.detail}>{copyText.lostReason(copy.lostReason)}</p> : null}
    </>
  );
}

const NO_NAMES: ReadonlyMap<string, string> = new Map();

export function CopyList({
  copies,
  onAdd,
  onMarkLost,
  onRecover,
  onRemove,
  disabled = false,
  subscriptionNames = NO_NAMES,
  onLinkSubscription,
}: CopyListProps) {
  const t = useTranslations("copy");

  return (
    <section className={styles.section}>
      <h2 className={controls.sectionLabel}>{t("where")}</h2>
      {copies.map((copy) => (
        <div key={copy.id} className={styles.card}>
          <div className={styles.main}>
            <span aria-hidden="true" className={styles.mark}>
              {copy.storeName.slice(0, STORE_MARK_LENGTH).toUpperCase()}
            </span>
            <div className={styles.text}>
              <p className={styles.store}>{copy.storeName}</p>
              <CopyDetail copy={copy} />
              {copy.kind === "subscription" ? (
                <SubscriptionLink copy={copy} names={subscriptionNames} disabled={disabled} onLink={onLinkSubscription} />
              ) : null}
            </div>
          </div>
          <div className={styles.actions}>
            {isLost(copy) ? (
              <button type="button" disabled={disabled} className={controls.ghost} onClick={() => onRecover(copy)}>
                {t("recover")}
              </button>
            ) : (
              <span className={controls.withHelp}>
                <button type="button" disabled={disabled} className={controls.ghost} onClick={() => onMarkLost(copy)}>
                  {t("markLost")}
                </button>
                <HelpTip help={HELP.lost} />
              </span>
            )}
            <button
              type="button"
              disabled={disabled}
              className={controls.ghost}
              aria-label={t("removeLabel", { store: copy.storeName })}
              onClick={() => onRemove(copy)}
            >
              {t("remove")}
            </button>
          </div>
        </div>
      ))}
      <button type="button" disabled={disabled} className={controls.dashed} onClick={onAdd}>
        <PlusIcon size={PLUS_ICON_SIZE} />
        {t("addAnother")}
      </button>
    </section>
  );
}
