"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import { useStatusNames } from "@/components/status/status-names";

import type { HelpText } from "./help-texts";
import styles from "./HelpTip.module.css";

type HelpTipProps = Readonly<{ help: HelpText }>;

/**
 * La ayuda abierta, para que una ventana emergente la cierre primero con Escape (ver Modal). Usa `:popover-open`, el
 * estado del navegador: una marca puesta por React llega después, y un Escape apenas abierta la ayuda cerraba la ventana.
 */
export const OPEN_HELP_SELECTOR = "[data-help-tip]:popover-open";

/**
 * Un «?» con el popover nativo: se cierra solo con Escape, tocando afuera o tocando otra vez el «?».
 * El foco no entra al popover, así que al cerrarlo sigue en el «?».
 */
export function HelpTip({ help }: HelpTipProps) {
  const t = useTranslations("help");
  // Una ayuda puede nombrar un estado de fábrica: dice su nombre actual («queda «Jugado»», `07` design.md §17).
  const names = useStatusNames();
  const id = useId();

  return (
    <>
      <button type="button" className={styles.button} popoverTarget={id} aria-label={t("label", { term: t(`${help}.term`) })}>
        <span className={styles.mark} aria-hidden="true">
          ?
        </span>
      </button>
      <div id={id} popover="auto" className={styles.popover} data-help-tip="">
        {t(`${help}.text`, names)}
      </div>
    </>
  );
}
