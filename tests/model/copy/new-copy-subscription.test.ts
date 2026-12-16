import { describe, expect, it } from "vitest";

import { buildNewCopy, validateCopyDetails } from "@/model/copy/new-copy";

describe("la suscripción de una copia nueva", () => {
  it("una copia Suscripción lleva la suscripción elegida hasta lo que se guarda", () => {
    const details = { kind: "subscription" as const, acquiredOn: null, familyOwner: null, subscriptionId: "game-pass" };

    const copy = buildNewCopy("tienda-game-pass", validateCopyDetails(details));

    expect(copy).toEqual({
      storeId: "tienda-game-pass",
      kind: "subscription",
      acquiredOn: null,
      familyOwner: null,
      subscriptionId: "game-pass",
    });
  });

  it("una copia de otro tipo no lleva suscripción aunque venga una", () => {
    const details = { kind: "purchased" as const, acquiredOn: null, familyOwner: null, subscriptionId: "game-pass" };

    const valid = validateCopyDetails(details);

    expect(valid).not.toHaveProperty("subscriptionId");
  });
});
