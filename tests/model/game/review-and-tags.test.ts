import { describe, expect, it } from "vitest";

import { ReviewTooLongError, TagRequiredError, TagTooLongError, TooManyTagsError } from "@/model/game/errors";
import { normalizeReview } from "@/model/game/review";
import { addTag, normalizeTag, removeTag, suggestTags, usedTags } from "@/model/game/tags";

describe("normalizeReview", () => {
  it("le saca los espacios de los bordes", () => {
    const text = "  Un clásico.  ";

    const review = normalizeReview(text);

    expect(review).toBe("Un clásico.");
  });

  it("una reseña con solo espacios es «sin reseña»", () => {
    const text = "   \n  ";

    const review = normalizeReview(text);

    expect(review).toBeNull();
  });

  it("acepta 10 000 caracteres y rechaza uno más", () => {
    const most = "a".repeat(10_000);

    const review = normalizeReview(most);

    expect(review).toHaveLength(10_000);
    expect(() => normalizeReview("a".repeat(10_001))).toThrow(ReviewTooLongError);
  });
});

describe("addTag", () => {
  it("Etiqueta nueva", () => {
    const gameTags: readonly string[] = [];

    const tags = addTag(gameTags, [], "  Para jugar   con amigos ");

    expect(tags).toEqual(["Para jugar con amigos"]);
  });

  it("toma la escritura de una que el usuario ya usa", () => {
    const used = ["Narrativo"];

    const tags = addTag([], used, "narrativo");

    expect(tags).toEqual(["Narrativo"]);
  });

  it("una etiqueta repetida no se suma dos veces", () => {
    const gameTags = ["Narrativo"];

    const tags = addTag(gameTags, gameTags, "NARRATIVO");

    expect(tags).toBe(gameTags);
  });

  it("rechaza 41 caracteres, una vacía y la etiqueta 21", () => {
    const twenty = Array.from({ length: 20 }, (_, index) => `Etiqueta ${index}`);

    expect(normalizeTag("a".repeat(40))).toHaveLength(40);
    expect(() => addTag([], [], "a".repeat(41))).toThrow(TagTooLongError);
    expect(() => addTag([], [], "   ")).toThrow(TagRequiredError);
    expect(() => addTag(twenty, [], "Una más")).toThrow(TooManyTagsError);
  });
});

describe("removeTag", () => {
  it("saca la etiqueta sin distinguir mayúsculas", () => {
    const gameTags = ["Narrativo", "Corto"];

    const tags = removeTag(gameTags, "narrativo");

    expect(tags).toEqual(["Corto"]);
  });
});

describe("usedTags y suggestTags", () => {
  it("Sugerencia", () => {
    const used = usedTags([{ tags: ["Para jugar con amigos"] }, { tags: ["Narrativo"] }]);

    const suggested = suggestTags(used, [], "Para");

    expect(suggested).toEqual(["Para jugar con amigos"]);
  });

  it("Última etiqueta", () => {
    const games = [{ tags: ["Narrativo"] }, { tags: ["Corto"] }];
    const afterRemoving = [{ tags: removeTag(games[0].tags, "Narrativo") }, games[1]];

    const suggested = suggestTags(usedTags(afterRemoving), [], "narr");

    expect(suggested).toEqual([]);
  });

  it("junta las de todos los juegos sin repetir", () => {
    const games = [{ tags: ["Narrativo", "Corto"] }, { tags: ["narrativo"] }, {}];

    const used = usedTags(games);

    expect(used).toEqual(["Corto", "Narrativo"]);
  });

  it("pone primero las que empiezan igual, no repite las del juego y sugiere 5 como máximo", () => {
    const used = ["Mundo abierto", "Abierto a todo", "Abismo", "Abu", "Abc", "Abd", "Abe"];

    const suggested = suggestTags(used, ["Abu"], "ab");

    expect(suggested).toEqual(["Abierto a todo", "Abismo", "Abc", "Abd", "Abe"]);
    expect(suggestTags(used, [], "abierto")).toEqual(["Abierto a todo", "Mundo abierto"]);
  });

  it("sin texto no sugiere nada", () => {
    const used = ["Narrativo"];

    const suggested = suggestTags(used, [], "  ");

    expect(suggested).toEqual([]);
  });
});
