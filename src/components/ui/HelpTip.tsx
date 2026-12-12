"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { useStatusNames } from "@/components/status/status-names";

import type { HelpText } from "./help-texts";
import styles from "./HelpTip.module.css";

type HelpTipProps = Readonly<{ help: HelpText }>;

/** Marca la ayuda abierta, para que una ventana emergente cierre primero la ayuda con Escape (ver Modal). */
export const OPEN_HELP_SELECTOR = '[data-help-open="true"]';

/**
 * Un «?» con el popover nativo: se cierra solo con Escape, tocando afuera o tocando otra vez el «?».
 * El foco no entra al popover, así que al cerrarlo sigue en el «?».
 */
export function HelpTip({ help }: HelpTipProps) {
  const t = useTranslations("help");
  // Una ayuda puede nombrar un estado de fábrica: dice su nombre actual («queda «Jugado»», `07` design.md §17).
  const names = useStatusNames();
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={styles.button} popoverTarget={id} aria-label={t("label", { term: t(`${help}.term`) })}>
        <span className={styles.mark} aria-hidden="true">
          ?
        </span>
      </button>
      <div
        id={id}
        popover="auto"
        className={styles.popover}
        data-help-open={open}
        onToggle={(event) => setOpen(event.newState === "open")}
      >
        {t(`${help}.text`, names)}
      </div>
    </>
  );
}
