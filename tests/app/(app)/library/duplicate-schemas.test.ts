import { describe, expect, it } from "vitest";

import { MAX_DUPLICATE_WARNING_IDS, stopDuplicateWarningSchema } from "@/app/(app)/library/duplicate-schemas";
import { parseInput } from "@/shared/parse-input";

function uuid(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

describe("stopDuplicateWarningSchema", () => {
  it("acepta de 1 a 500 ids", () => {
    const ids = Array.from({ length: MAX_DUPLICATE_WARNING_IDS }, (_, index) => uuid(index + 1));

    const parsed = parseInput(stopDuplicateWarningSchema, ids);

    expect(parsed).toHaveLength(MAX_DUPLICATE_WARNING_IDS);
  });

  it.each([
    { name: "una lista vacía", ids: [] },
    { name: "más de 500 ids", ids: Array.from({ length: MAX_DUPLICATE_WARNING_IDS + 1 }, (_, index) => uuid(index + 1)) },
    { name: "un id que no es uuid", ids: ["no-es-uuid"] },
  ])("rechaza $name con el formato de error de shared", ({ ids }) => {
    const parse = () => parseInput(stopDuplicateWarningSchema, ids);

    expect(parse).toThrow(expect.objectContaining({ code: "INVALID_REQUEST" }));
  });
});
