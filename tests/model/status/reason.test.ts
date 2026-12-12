import { describe, expect, it } from "vitest";

import { ReasonNameRequiredError, ReasonNameTakenError, ReasonNameTooLongError } from "@/model/status/errors";
import {
  DEFAULT_REASONS,
  hasDefaultReasonName,
  planNewReason,
  type Reason,
  validateReasonName,
} from "@/model/status/reason";

const REASONS: readonly Reason[] = DEFAULT_REASONS.map((value) => ({ ...value, id: value.systemKey ?? "" }));

describe("motivos", () => {
  it("los de fábrica son Me aburrió, Muy difícil, Problemas técnicos, Me falta tiempo, Lo retomo después y Sin gente para jugar", () => {
    const defaults = DEFAULT_REASONS;

    const names = defaults.toSorted((a, b) => a.position - b.position).map(({ name }) => name);

    expect(names).toEqual([
      "Me aburrió",
      "Muy difícil",
      "Problemas técnicos",
      "Me falta tiempo",
      "Lo retomo después",
      "Sin gente para jugar",
    ]);
  });

  it("uno nuevo va al final, sin system_key", () => {
    const reasons = REASONS;

    const planned = planNewReason(reasons, "  Me lo spoilearon ");

    expect(planned).toEqual({ name: "Me lo spoilearon", position: 7, systemKey: null });
  });

  it("rechaza un nombre repetido sin distinguir mayúsculas ni acentos", () => {
    const reasons = REASONS;

    const validate = () => validateReasonName(reasons, "me aburrio");

    expect(validate).toThrow(ReasonNameTakenError);
  });

  it("rechaza un nombre vacío y uno de más de 30 caracteres", () => {
    const reasons = REASONS;

    expect(() => validateReasonName(reasons, "  ")).toThrow(ReasonNameRequiredError);
    expect(() => validateReasonName(reasons, "a".repeat(31))).toThrow(ReasonNameTooLongError);
  });

  it("deja dejarle su nombre al propio motivo", () => {
    const reasons = REASONS;

    const name = validateReasonName(reasons, "Me Aburrió", "bored");

    expect(name).toBe("Me Aburrió");
  });

  it("un motivo de fábrica renombrado deja de mostrarse con el nombre por defecto", () => {
    const [bored] = REASONS;

    const defaults = [hasDefaultReasonName(bored), hasDefaultReasonName({ ...bored, name: "Me cansé" })];

    expect(defaults).toEqual([true, false]);
  });
});
