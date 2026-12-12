import { ScoreOutOfRangeError } from "@/model/game/errors";

export const MIN_SCORE = 0;
export const MAX_SCORE = 10;
export const SCORE_STEP = 0.1;

const DECIMAL_FACTOR = 10;

function roundToDecimal(value: number): number {
  return Math.round(value * DECIMAL_FACTOR) / DECIMAL_FACTOR;
}

/** El rango se valida antes de redondear: 10.04 no es un puntaje válido aunque redondee a 10.0. */
export function normalizeScore(value: number): number {
  if (Number.isNaN(value) || value < MIN_SCORE || value > MAX_SCORE) {
    throw new ScoreOutOfRangeError();
  }

  return roundToDecimal(value);
}

/** Sin puntaje no es lo mismo que 0.0: `null` queda `null`. */
export function normalizeOptionalScore(value: number | null): number | null {
  return value === null ? null : normalizeScore(value);
}

export const SCORE_RANGES = [
  "horrible",
  "veryBad",
  "bad",
  "weak",
  "average",
  "passable",
  "good",
  "veryGood",
  "excellent",
  "masterpiece",
] as const;

/** La clave de cada rango; el nombre sale del catálogo, en `score.labels.<clave>` (`07` design.md §11). */
export type ScoreRange = (typeof SCORE_RANGES)[number];

/** Desde qué puntaje empieza cada rango: 0.0–1.9 Horrible, …, 9.0–9.9 Excelente y 10.0 Obra maestra. */
const RANGE_MINIMUMS: ReadonlyArray<readonly [minimum: number, range: ScoreRange]> = [
  [10, "masterpiece"],
  [9, "excellent"],
  [8, "veryGood"],
  [7, "good"],
  [6, "passable"],
  [5, "average"],
  [4, "weak"],
  [3, "bad"],
  [2, "veryBad"],
  [MIN_SCORE, "horrible"],
];

export function scoreRange(score: number): ScoreRange {
  return RANGE_MINIMUMS.find(([minimum]) => score >= minimum)?.[1] ?? "horrible";
}

/** Lo que escribe el usuario en el campo: acepta coma decimal. `null` si todavía no es un puntaje válido. */
export function parseScoreText(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));

  if (text.trim() === "" || Number.isNaN(value) || value < MIN_SCORE || value > MAX_SCORE) {
    return null;
  }

  return roundToDecimal(value);
}

export function formatScore(score: number): string {
  return score.toFixed(1);
}

/** Los botones de ±0.1 frenan en los extremos en lugar de fallar. */
export function stepScore(score: number, delta: number): number {
  return Math.min(MAX_SCORE, Math.max(MIN_SCORE, roundToDecimal(score + delta)));
}
