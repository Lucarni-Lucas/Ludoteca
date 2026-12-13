"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { Toggle } from "@/components/ui/Toggle";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";

import { setDuplicateWarningAction } from "./duplicate-actions";

type DuplicateWarningSectionProps = Readonly<{
  gameId: string;
  /** Vacío en el juego es prendido, como en los de siempre. */
  warnDuplicate: boolean | undefined;
}>;

/** En todos los juegos, tengan o no dos copias: el cambio se ve en el propio interruptor (`06` design.md §10). */
export function DuplicateWarningSection({ gameId, warnDuplicate }: DuplicateWarningSectionProps) {
  const t = useTranslations("game.duplicateWarning");
  const { canSave } = useConnectivity();
  const save = useServerAction(setDuplicateWarningAction);
  const [checked, setChecked] = useState(warnDuplicate !== false);

  async function change(on: boolean): Promise<void> {
    setChecked(on);
    const result = await save.run(gameId, on);

    if (!result.ok) {
      setChecked(!on);
    }
  }

  return (
    <div>
      <Toggle label={t("label")} checked={checked} disabled={!canSave || save.pending} onCheckedChange={(on) => void change(on)} />
      {save.errorMessage ? <p className={controls.error}>{save.errorMessage}</p> : null}
    </div>
  );
}
