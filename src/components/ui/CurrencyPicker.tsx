"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { useCurrencies, useCurrencyName } from "@/hooks/use-currencies";
import { matchesCurrency } from "@/model/game/currency";

import controls from "./controls.module.css";
import styles from "./CurrencyPicker.module.css";

type CurrencyPickerProps = Readonly<{
  label: string;
  value: string | null;
  onChange: (code: string) => void;
}>;

/**
 * Un botón que despliega, dentro del mismo diálogo, un buscador y la lista de monedas como botones de 44 px.
 * A mano y no con una primitiva: un `<select>` no tiene buscador y `<datalist>` cambia con cada celu (`06` design.md §12).
 */
export function CurrencyPicker({ label, value, onChange }: CurrencyPickerProps) {
  const t = useTranslations("currency");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const options = useCurrencies(open);
  const chosenName = useCurrencyName(value);
  const listId = useId();
  const labelId = useId();
  const visible = query.trim() === "" ? options : options.filter((option) => matchesCurrency(option, query));

  function choose(code: string): void {
    onChange(code);
    setOpen(false);
    setQuery("");
  }

  return (
    <div className={controls.field}>
      <span id={labelId}>{label}</span>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={listId}
        aria-describedby={labelId}
        onClick={() => setOpen((current) => !current)}
      >
        {value ? t("option", { code: value, name: chosenName ?? value }) : t("choose")}
      </button>

      {open ? (
        <div id={listId} className={styles.panel}>
          <input
            className={controls.input}
            type="search"
            aria-label={t("search")}
            placeholder={t("search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className={styles.list} aria-label={t("list")}>
            {visible.map((option) => (
              <li key={option.code}>
                <button
                  type="button"
                  className={styles.option}
                  aria-pressed={option.code === value}
                  onClick={() => choose(option.code)}
                >
                  {t("option", { code: option.code, name: option.name })}
                </button>
              </li>
            ))}
          </ul>
          {visible.length === 0 ? <p className={controls.hint}>{t("none")}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
