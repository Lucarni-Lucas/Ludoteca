import { describe, expect, it } from "vitest";

import { formatCardHours } from "@/model/game/library-game";

describe("formatCardHours", () => {
  it.each([
    [0, "0", "0"],
    [5.3333, "5.3", "5.3"],
    [999.94, "999.9", "999.9"],
    [999.96, "1.000", "1,000"],
    [1024, "1.024", "1,024"],
    [12345.6, "12.346", "12,346"],
    [1234567, "1.234.567", "1,234,567"],
  ])("Mil horas: %d h se escribe «%s» en español y «%s» en inglés", (hours, spanish, english) => {
    const separators = [".", ","];

    const texts = separators.map((separator) => formatCardHours(hours, separator));

    expect(texts).toEqual([spanish, english]);
  });
});
