"use client";

import { useTranslations } from "next-intl";

import { scoreRange } from "@/model/game/score";

/** El nombre del rango del puntaje, del catálogo; vacío si no hay puntaje o las etiquetas están apagadas. */
export function useScoreText(showLabel: boolean) {
  const t = useTranslations("score.labels");

  return {
    label: (score: number | null): string | null => (showLabel && score !== null ? t(scoreRange(score)) : null),
  };
}
