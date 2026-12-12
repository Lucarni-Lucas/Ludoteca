import { describe, expect, it } from "vitest";

import { gamesInGroup } from "@/model/import/review";

import { entry, ignItem, openReview } from "../../model/import/import-fixtures";
import { createFakeImportRepo, setup, STATUSES, USER_ID } from "./fakes";

function withReview(entries: Parameters<typeof openReview>[0]) {
  const importRepo = createFakeImportRepo();
  importRepo.state.review = openReview(entries, []);
  return importRepo;
}

const PLAYING_OFF = STATUSES.map((status) => (status.systemKey === "playing" ? { ...status, active: false } : status));

describe("estados desactivados en la importación", () => {
  it("un juego que IGN trae en un estado desactivado pregunta en «Elegí un estado»", async () => {
    const hades = entry("Hades", [ignItem("Hades", { ignStatuses: ["playing"], ignScore: 9 })]);
    const { service } = setup({ importRepo: withReview([hades]), statuses: PLAYING_OFF });

    const overview = await service.getOverview(USER_ID);

    expect(gamesInGroup(overview.review, "status").map((game) => game.title)).toEqual(["Hades"]);
  });

  it("las respuestas de «Elegí un estado» no ofrecen el desactivado", async () => {
    const hades = entry("Hades", [ignItem("Hades", { ignStatuses: ["playing"], ignScore: 9 })]);
    const { service } = setup({ importRepo: withReview([hades]), statuses: PLAYING_OFF });

    const overview = await service.getOverview(USER_ID);

    const [game] = gamesInGroup(overview.review, "status");
    const offered = game.choices.flatMap((choice) => (choice.kind === "status" ? [choice.status.systemKey] : []));
    expect(offered).not.toContain("playing");
  });

  it("con el estado activo entra sin preguntar", async () => {
    const hades = entry("Hades", [ignItem("Hades", { ignStatuses: ["playing"], ignScore: 9 })]);
    const { service } = setup({ importRepo: withReview([hades]), statuses: STATUSES });

    const overview = await service.getOverview(USER_ID);

    expect(gamesInGroup(overview.review, "status")).toEqual([]);
  });
});
