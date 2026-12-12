import { describe, expect, it } from "vitest";

import { entryInputSchema, manualGameInputSchema } from "@/app/(app)/add/manual-game-schema";
import { InvalidRequestError } from "@/shared/app-error";
import { parseInput } from "@/shared/parse-input";

const ENTRY = { copies: [], statusId: "", score: null };

describe("nota al agregar en el esquema de alta", () => {
  it("le saca los espacios de los bordes", () => {
    const values = { ...ENTRY, note: "  Me lo recomendó Martín  " };

    const input = parseInput(entryInputSchema, values);

    expect(input.note).toBe("Me lo recomendó Martín");
  });

  it("vacía o con solo espacios no viaja", () => {
    const blank = { ...ENTRY, note: "   " };
    const missing = ENTRY;

    const inputs = [parseInput(entryInputSchema, blank), parseInput(entryInputSchema, missing)];

    expect(inputs[0]).not.toHaveProperty("note");
    expect(inputs[1]).not.toHaveProperty("note");
  });

  it("también va en el alta a mano", () => {
    const values = {
      ...ENTRY,
      title: "Cartas del Faro",
      coverUrl: "",
      pageUrl: "",
      year: "",
      estimatedHours: "",
      note: "Me lo recomendó Martín",
    };

    const input = parseInput(manualGameInputSchema, values);

    expect(input.note).toBe("Me lo recomendó Martín");
  });

  it("rechaza una nota de más de 2000 caracteres con su aviso", () => {
    const values = { ...ENTRY, note: "a".repeat(2001) };

    const parse = () => parseInput(entryInputSchema, values);

    expect(parse).toThrow(InvalidRequestError);
    expect(parse).toThrow(expect.objectContaining({ validationKey: "logNoteTooLong" }));
  });
});
