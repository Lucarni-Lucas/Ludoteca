// @vitest-environment jsdom
// La sección es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReviewSection } from "@/app/(app)/games/[id]/review-section";

import { renderWithIntl } from "../../../../i18n/render-with-intl";

const actions = vi.hoisted(() => ({ saveReviewAction: vi.fn() }));

vi.mock("@/app/(app)/games/[id]/actions", () => actions);

describe("ReviewSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Escribir la reseña avisa «Reseña guardada»", async () => {
    actions.saveReviewAction.mockResolvedValue({ ok: true, data: "saved" });
    renderWithIntl(<ReviewSection gameId="hollow" review={null} />);

    await userEvent.type(screen.getByRole("textbox", { name: "Tu reseña" }), "Una joya.");
    await userEvent.click(screen.getByRole("button", { name: "Guardar reseña" }));

    expect(actions.saveReviewAction).toHaveBeenCalledWith("hollow", "Una joya.");
    expect(screen.getByRole("status")).toHaveTextContent("Reseña guardada");
  });

  it("vaciarla avisa «Reseña borrada»", async () => {
    actions.saveReviewAction.mockResolvedValue({ ok: true, data: "cleared" });
    renderWithIntl(<ReviewSection gameId="hollow" review="Una joya." />);

    await userEvent.clear(screen.getByRole("textbox", { name: "Tu reseña" }));
    await userEvent.click(screen.getByRole("button", { name: "Guardar reseña" }));

    expect(screen.getByRole("status")).toHaveTextContent("Reseña borrada");
  });
});
