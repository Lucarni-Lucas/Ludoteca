import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addJournalEntryAction,
  addTagAction,
  noteAbandonAction,
  removeJournalEntryAction,
  removeTagAction,
  saveReviewAction,
  updateJournalEntryAction,
} from "@/app/(app)/games/[id]/actions";
import type { JournalEntryFormInput } from "@/app/(app)/games/[id]/game-schemas";

const { requireSessionUser, addEntry, updateEntry, removeEntry, noteAbandon, saveReview, addTag, removeTag, revalidatePath } = vi.hoisted(() => ({
  saveReview: vi.fn(async () => "saved"),
  addTag: vi.fn(async () => []),
  removeTag: vi.fn(async () => []),
  noteAbandon: vi.fn(async () => undefined),
  requireSessionUser: vi.fn(async () => ({ id: "usuario", email: "lucas@example.com", name: null })),
  addEntry: vi.fn(async () => undefined),
  updateEntry: vi.fn(async () => undefined),
  removeEntry: vi.fn(async () => undefined),
  revalidatePath: vi.fn(),
}));

vi.mock("@/security/session", () => ({ requireSessionUser }));
vi.mock("@/service/journal/instance", () => ({ getJournalService: () => ({ addEntry, updateEntry, removeEntry, noteAbandon }) }));
vi.mock("@/service/game/instance", () => ({ getReviewService: () => ({ saveReview }), getTagService: () => ({ addTag, removeTag }) }));
vi.mock("@/service/copy/instance", () => ({}));
vi.mock("@/i18n/locale", () => ({ getRequestLocale: async () => "es" }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const GAME_ID = "00000000-0000-4000-8000-00000000000a";
const ENTRY_ID = "00000000-0000-4000-8000-0000000000e1";
const VALUES: JournalEntryFormInput = { occurredOn: "", hours: "2", minutes: "10", note: "Me cuesta dejar de leer" };
const DURATION_MESSAGE = "Poné las horas de 0 a 9999 y los minutos de 0 a 59";

describe("acciones del diario", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("manda al servicio el tiempo en números, la fecha vacía como «hoy» y el texto sin los espacios de los bordes", async () => {
    const values = { ...VALUES, note: "  Me cuesta dejar de leer  " };

    const result = await addJournalEntryAction(GAME_ID, values);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(addEntry).toHaveBeenCalledWith("usuario", GAME_ID, {
      occurredOn: null,
      hours: 2,
      minutes: 10,
      note: "Me cuesta dejar de leer",
    });
  });

  it("toma el tiempo y el texto vacíos como «sin tiempo» y «sin texto»", async () => {
    const values = { occurredOn: "2026-11-01", hours: "", minutes: "", note: "   " };

    await addJournalEntryAction(GAME_ID, values);

    expect(addEntry).toHaveBeenCalledWith("usuario", GAME_ID, { occurredOn: "2026-11-01", hours: null, minutes: null, note: null });
  });

  it.each([
    { name: "horas no enteras", values: { ...VALUES, hours: "1.5" }, message: DURATION_MESSAGE },
    { name: "minutos 60", values: { ...VALUES, minutes: "60" }, message: DURATION_MESSAGE },
    { name: "minutos negativos", values: { ...VALUES, minutes: -1 }, message: DURATION_MESSAGE },
    { name: "una fecha mal escrita", values: { ...VALUES, occurredOn: "3/3/2024" }, message: "El pedido no es válido." },
    {
      name: "un texto de más de 2000 caracteres",
      values: { ...VALUES, note: "a".repeat(2001) },
      message: "El texto puede tener hasta 2000 caracteres",
    },
  ])("rechaza $name con el formato de error de shared/", async ({ values, message }) => {
    const input = values;

    const result = await addJournalEntryAction(GAME_ID, input);

    expect(result).toEqual({ ok: false, error: { code: "INVALID_REQUEST", message } });
    expect(addEntry).not.toHaveBeenCalled();
  });

  it("acepta un texto de 2000 caracteres", async () => {
    const values = { ...VALUES, note: "a".repeat(2000) };

    const result = await addJournalEntryAction(GAME_ID, values);

    expect(result.ok).toBe(true);
  });

  it("edita una entrada y refresca la ficha y la biblioteca", async () => {
    const values = VALUES;

    await updateJournalEntryAction(GAME_ID, ENTRY_ID, values);

    expect(updateEntry).toHaveBeenCalledWith("usuario", ENTRY_ID, expect.objectContaining({ hours: 2, minutes: 10 }));
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([`/games/${GAME_ID}`, "/library"]);
  });

  it("borra una entrada", async () => {
    const id = ENTRY_ID;

    await removeJournalEntryAction(GAME_ID, id);

    expect(removeEntry).toHaveBeenCalledWith("usuario", ENTRY_ID);
  });

  it("rechaza una entrada con un id que no es uuid", async () => {
    const id = "entrada";

    const result = await removeJournalEntryAction(GAME_ID, id);

    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_REQUEST" } });
    expect(removeEntry).not.toHaveBeenCalled();
  });
});

describe("noteAbandonAction", () => {
  const REASON_ID = "00000000-0000-4000-8000-0000000000b1";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("manda los motivos y la nota sin los espacios de los bordes", async () => {
    const values = { reasonIds: [REASON_ID], note: "  Muy largo  " };

    const result = await noteAbandonAction(GAME_ID, values);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(noteAbandon).toHaveBeenCalledWith("usuario", GAME_ID, { reasonIds: [REASON_ID], note: "Muy largo" });
  });

  it.each([
    { name: "un motivo que no es uuid", values: { reasonIds: ["bored"], note: "" } },
    { name: "más de 20 motivos", values: { reasonIds: Array.from({ length: 21 }, () => REASON_ID), note: "" } },
    { name: "una nota de más de 2000 caracteres", values: { reasonIds: [], note: "a".repeat(2001) } },
  ])("rechaza $name", async ({ values }) => {
    const input = values;

    const result = await noteAbandonAction(GAME_ID, input);

    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_REQUEST" } });
    expect(noteAbandon).not.toHaveBeenCalled();
  });
});

describe("acciones de reseña y etiquetas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("la reseña llega sin los espacios de los bordes, y vacía como «sin reseña»", async () => {
    await saveReviewAction(GAME_ID, "  Una joya.  ");
    await saveReviewAction(GAME_ID, "   ");

    expect(saveReview).toHaveBeenNthCalledWith(1, "usuario", GAME_ID, "Una joya.");
    expect(saveReview).toHaveBeenNthCalledWith(2, "usuario", GAME_ID, null);
  });

  it.each([
    { name: "vacía", tag: "   " },
    { name: "de más de 40 caracteres", tag: "a".repeat(41) },
  ])("rechaza una etiqueta $name", async ({ tag }) => {
    const name = tag;

    const results = [await addTagAction(GAME_ID, name), await removeTagAction(GAME_ID, name)];

    expect(results).toEqual([
      { ok: false, error: { code: "INVALID_REQUEST", message: "Escribí una etiqueta de hasta 40 caracteres" } },
      { ok: false, error: { code: "INVALID_REQUEST", message: "Escribí una etiqueta de hasta 40 caracteres" } },
    ]);
    expect(addTag).not.toHaveBeenCalled();
    expect(removeTag).not.toHaveBeenCalled();
  });

  it("agrega y quita etiquetas", async () => {
    await addTagAction(GAME_ID, " Para jugar con amigos ");
    await removeTagAction(GAME_ID, "Narrativo");

    expect(addTag).toHaveBeenCalledWith("usuario", GAME_ID, "Para jugar con amigos");
    expect(removeTag).toHaveBeenCalledWith("usuario", GAME_ID, "Narrativo");
  });
});
