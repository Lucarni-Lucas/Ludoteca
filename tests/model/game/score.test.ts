import { describe, expect, it } from "vitest";

import { ScoreOutOfRangeError } from "@/model/game/errors";
import { formatScore, normalizeScore, SCORE_STEP, scoreRange, stepScore } from "@/model/game/score";

describe("normalizeScore", () => {
  it("Más de un decimal", () => {
    const written = 9.35;

    const score = normalizeScore(written);

    expect(score).toBeCloseTo(9.4, 10);
  });

  it.each([0, 10, 7.5])("acepta %s", (value) => {
    const written = value;

    const score = normalizeScore(written);

    expect(score).toBe(value);
  });

  it.each([-0.1, 10.04, 11, Number.NaN])("rechaza %s con ScoreOutOfRangeError", (value) => {
    const written = value;

    const normalize = () => normalizeScore(written);

    expect(normalize).toThrow(ScoreOutOfRangeError);
  });
});

describe("scoreRange", () => {
  it.each([
    { name: "Excelente", score: 9.8, expected: "excellent" },
    { name: "Obra maestra", score: 10, expected: "masterpiece" },
    { name: "Puntaje cero", score: 0, expected: "horrible" },
  ])("$name", ({ score, expected }) => {
    const value = score;

    const range = scoreRange(value);

    expect(range).toBe(expected);
  });

  it("Borde de un rango", () => {
    const scores = [8.9, 9];

    const ranges = scores.map(scoreRange);

    expect(ranges).toEqual(["veryGood", "excellent"]);
  });

  it.each([
    { score: 0, expected: "horrible" },
    { score: 1.9, expected: "horrible" },
    { score: 2, expected: "veryBad" },
    { score: 2.9, expected: "veryBad" },
    { score: 3, expected: "bad" },
    { score: 3.9, expected: "bad" },
    { score: 4, expected: "weak" },
    { score: 4.9, expected: "weak" },
    { score: 5, expected: "average" },
    { score: 5.9, expected: "average" },
    { score: 6, expected: "passable" },
    { score: 6.9, expected: "passable" },
    { score: 7, expected: "good" },
    { score: 7.9, expected: "good" },
    { score: 8, expected: "veryGood" },
    { score: 8.9, expected: "veryGood" },
    { score: 9, expected: "excellent" },
    { score: 9.9, expected: "excellent" },
  ])("$score es «$expected»", ({ score, expected }) => {
    const value = score;

    const range = scoreRange(value);

    expect(range).toBe(expected);
  });
});

describe("stepScore", () => {
  it.each([
    { score: 7, delta: SCORE_STEP, expected: 7.1 },
    { score: 0.3, delta: -SCORE_STEP, expected: 0.2 },
    { score: 10, delta: SCORE_STEP, expected: 10 },
    { score: 0, delta: -SCORE_STEP, expected: 0 },
  ])("$score con $delta da $expected", ({ score, delta, expected }) => {
    const current = score;

    const next = stepScore(current, delta);

    expect(next).toBe(expected);
  });
});

describe("formatScore", () => {
  it("siempre muestra un decimal", () => {
    const score = 8;

    const text = formatScore(score);

    expect(text).toBe("8.0");
  });
});
