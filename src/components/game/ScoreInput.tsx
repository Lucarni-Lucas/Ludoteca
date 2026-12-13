"use client";

import * as Slider from "@radix-ui/react-slider";
import { useTranslations } from "next-intl";
import { type CSSProperties, useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { useScoreText } from "@/hooks/use-score-text";
import {
  formatScore,
  MAX_SCORE,
  MIN_SCORE,
  parseScoreText,
  SCORE_STEP,
  stepScore,
} from "@/model/game/score";

import styles from "./ScoreInput.module.css";

/** De dónde vino el cambio: la ficha guarda distinto según sea un botón, el campo o la barra. */
export type ScoreChangeSource = "step" | "text" | "slide" | "release" | "clear";

type ScoreInputProps = Readonly<{
  value: number | null;
  errorMessage?: string | null;
  /** «Mostrar etiqueta del puntaje»: « · Excelente» al lado del número (`07` design.md §11). */
  showLabel?: boolean;
  onChange: (next: number | null, source: ScoreChangeSource) => void;
  /** Sin conexión no se puede guardar el puntaje: se ve pero no se cambia. */
  disabled?: boolean;
}>;


/** Controlado: muestra el puntaje y avisa cada cambio, sin guardar nada. Lo usan la ficha y el formulario de alta. */
export function ScoreInput({ value, errorMessage = null, showLabel = false, onChange, disabled = false }: ScoreInputProps) {
  const t = useTranslations("game.score");
  const rangeLabel = useScoreText(showLabel).label(value);
  const labelText = rangeLabel ? ` · ${rangeLabel}` : "";
  const [draft, setDraft] = useState<string | null>(null);

  function step(delta: number): void {
    setDraft(null);
    onChange(stepScore(value ?? MIN_SCORE, delta), "step");
  }

  function handleDraft(text: string): void {
    const parsed = parseScoreText(text);

    setDraft(text);

    if (parsed !== null) {
      onChange(parsed, "text");
    }
  }

  function clearScore(): void {
    setDraft(null);
    onChange(null, "clear");
  }

  const shown = value === null ? "" : formatScore(value);
  // Sin puntaje, la barra queda en 0 hasta el primer toque.
  const sliderStyle = { "--score-p": ((value ?? MIN_SCORE) - MIN_SCORE) / (MAX_SCORE - MIN_SCORE) } as CSSProperties;

  return (
    <section className={styles.section}>
      <h2 className={controls.sectionLabel}>{t("title")}</h2>
      <div className={styles.row}>
        <button type="button" className={styles.step} aria-label={t("down")} disabled={disabled} onClick={() => step(-SCORE_STEP)}>
          −.1
        </button>
        <div className={styles.center}>
          <input
            className={styles.number}
            type="text"
            inputMode="decimal"
            aria-label={t("input")}
            disabled={disabled}
            placeholder="—"
            value={draft ?? shown}
            onChange={(event) => handleDraft(event.target.value)}
            onBlur={() => setDraft(null)}
          />
          {/* Siempre presente, para que el número no salte cuando se define el puntaje. */}
          <span className={styles.label}>{value === null ? t("none") : labelText}</span>
        </div>
        <button type="button" className={styles.step} aria-label={t("up")} disabled={disabled} onClick={() => step(SCORE_STEP)}>
          +.1
        </button>
      </div>
      {/* Solo el número: la etiqueta («Excelente») vuelve en 07 como opción de Ajustes (design.md §11). */}
      <output className={controls.visuallyHidden}>{value === null ? t("none") : `${formatScore(value)}${labelText}`}</output>
      <div className={styles.sliderBlock}>
        <Slider.Root
          className={styles.slider}
          style={sliderStyle}
          min={MIN_SCORE}
          max={MAX_SCORE}
          step={SCORE_STEP}
          disabled={disabled}
          value={[value ?? MIN_SCORE]}
          onValueChange={([next]) => {
            setDraft(null);
            onChange(next, "slide");
          }}
          onValueCommit={([next]) => onChange(next, "release")}
        >
          {/* Sin Slider.Range: el relleno es un gradiente de la barra que termina en el centro del círculo. */}
          <Slider.Track className={styles.track} />
          <Slider.Thumb className={styles.thumb} aria-label={t("slider")} />
        </Slider.Root>
        <span className={styles.scale} aria-hidden="true">
          <span>0</span>
          <span>5</span>
          <span>10</span>
        </span>
      </div>
      {value === null ? null : (
        <button type="button" className={`${controls.ghost} ${styles.clear}`} disabled={disabled} onClick={clearScore}>
          {t("clear")}
        </button>
      )}
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </section>
  );
}
