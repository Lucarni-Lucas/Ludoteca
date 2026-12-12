import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { StatusNotFoundError } from "@/model/status/errors";
import { planNewStatus } from "@/model/status/status-edit";
import { DEFAULT_STATUSES, type Status } from "@/model/status/status";
import { createJournalRepository } from "@/persistence/repository/journal/journal-repository";
import type { StatusRepository } from "@/persistence/repository/status/status-repository";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { createRepositories, entry, igdbData, type Repositories, statusNamed, TODAY } from "../game/game-fixtures";
import { MISSING_ID, USER_A, USER_B } from "../users";

describe("editar estados en el repositorio", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let statuses: StatusRepository;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    statuses = repositories.statuses;
    await statuses.insertDefaults(USER_A, DEFAULT_STATUSES);
    await statuses.insertDefaults(USER_B, DEFAULT_STATUSES);
    statusesA = await statuses.listByUser(USER_A);
    statusesB = await statuses.listByUser(USER_B);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function createReplaying(userId = USER_A, own = statusesA): Promise<Status> {
    return statuses.insert(userId, planNewStatus(own, "in_progress", "Rejugando"));
  }

  it("crea un estado propio, activo y al final de su grupo", async () => {
    const created = await createReplaying();

    const found = await statuses.findById(USER_A, created.id);

    expect(found).toEqual({
      id: created.id,
      group: "in_progress",
      name: "Rejugando",
      color: "lime",
      position: 3,
      systemKey: null,
    });
  });

  it("renombra solo el estado pedido", async () => {
    const wishlist = statusNamed(statusesA, "Quiero jugarlo");

    await statuses.rename(USER_A, wishlist.id, "Lo próximo");

    const after = await statuses.listByUser(USER_A);
    expect(after.find(({ id }) => id === wishlist.id)?.name).toBe("Lo próximo");
    expect(after.filter(({ name }) => name === "Lo próximo")).toHaveLength(1);
    expect(statusNamed(after, "Backlog").name).toBe("Backlog");
  });

  it("guarda varias posiciones juntas", async () => {
    const playing = statusNamed(statusesA, "Jugando");
    const paused = statusNamed(statusesA, "En pausa");

    await statuses.savePositions(USER_A, [
      { id: paused.id, position: 1 },
      { id: playing.id, position: 2 },
    ]);

    const after = await statuses.listByUser(USER_A);
    expect([statusNamed(after, "En pausa").position, statusNamed(after, "Jugando").position]).toEqual([1, 2]);
  });

  it("si una posición es ajena no guarda ninguna", async () => {
    const playing = statusNamed(statusesA, "Jugando");
    const ofB = statusNamed(statusesB, "Jugando");

    const save = statuses.savePositions(USER_A, [
      { id: playing.id, position: 5 },
      { id: ofB.id, position: 9 },
    ]);

    await expect(save).rejects.toThrow(StatusNotFoundError);
    expect(statusNamed(await statuses.listByUser(USER_A), "Jugando").position).toBe(1);
    expect(statusNamed(await statuses.listByUser(USER_B), "Jugando").position).toBe(1);
  });

  it("desactiva y vuelve a activar", async () => {
    const tried = statusNamed(statusesA, "Lo probé");

    await statuses.setActive(USER_A, tried.id, false);
    const off = await statuses.findById(USER_A, tried.id);
    await statuses.setActive(USER_A, tried.id, true);
    const on = await statuses.findById(USER_A, tried.id);

    expect(off?.active).toBe(false);
    expect(on).not.toHaveProperty("active");
  });

  it("un estado borrado no vuelve en listByUser pero el diario lo sigue nombrando", async () => {
    const replaying = await createReplaying();
    const { gameId } = await repositories.games.addIgdbGame(USER_A, igdbData(1, "Hades"), entry(statusesA));
    const backlog = statusNamed(statusesA, "Backlog");
    const toReplaying = { statusId: replaying.id, statusSince: TODAY, entry: { occurredOn: TODAY, fromStatusId: backlog.id, toStatusId: replaying.id } };
    const toBacklog = { statusId: backlog.id, statusSince: TODAY, entry: { occurredOn: TODAY, fromStatusId: replaying.id, toStatusId: backlog.id } };
    await repositories.games.applyStatusChange(USER_A, gameId, toReplaying);
    await repositories.games.applyStatusChange(USER_A, gameId, toBacklog);

    await statuses.markRemoved(USER_A, replaying.id);

    const listed = await statuses.listByUser(USER_A);
    const journal = await createJournalRepository(database.db).listForGame(USER_A, gameId);
    expect(listed.map(({ id }) => id)).not.toContain(replaying.id);
    expect(await statuses.findById(USER_A, replaying.id)).toBeNull();
    expect(journal.map((item) => (item.kind === "status_change" ? item.status.name : null))).toContain("Rejugando");
  });

  it("cuenta solo los juegos del usuario en ese estado", async () => {
    const backlogA = statusNamed(statusesA, "Backlog");
    await repositories.games.addIgdbGame(USER_A, igdbData(1, "Hades"), entry(statusesA));
    await repositories.games.addIgdbGame(USER_A, igdbData(2, "Celeste"), entry(statusesA));
    await repositories.games.addIgdbGame(USER_A, igdbData(3, "Frostpunk"), entry(statusesA, "Jugando"));
    await repositories.games.addIgdbGame(USER_B, igdbData(1, "Hades"), entry(statusesB));

    const count = await statuses.countGames(USER_A, backlogA.id);

    expect(count).toBe(2);
  });

  describe("el usuario A no ve ni cambia nada del B", () => {
    it.each([
      { name: "renombrar", act: (repo: StatusRepository, id: string) => repo.rename(USER_A, id, "Ajeno") },
      { name: "desactivar", act: (repo: StatusRepository, id: string) => repo.setActive(USER_A, id, false) },
      { name: "borrar", act: (repo: StatusRepository, id: string) => repo.markRemoved(USER_A, id) },
    ])("no puede $name un estado del B", async ({ act }) => {
      const ofB = await createReplaying(USER_B, statusesB);

      const change = act(statuses, ofB.id);

      await expect(change).rejects.toThrow(StatusNotFoundError);
      expect(await statuses.findById(USER_B, ofB.id)).toEqual(ofB);
    });

    it("no cuenta juegos de un estado del B", async () => {
      const backlogB = statusNamed(statusesB, "Backlog");
      await repositories.games.addIgdbGame(USER_B, igdbData(1, "Hades"), entry(statusesB));

      const count = await statuses.countGames(USER_A, backlogB.id);

      expect(count).toBe(0);
    });

    it("un id que no existe lo informa", async () => {
      const missing = MISSING_ID;

      const rename = statuses.rename(USER_A, missing, "Nada");

      await expect(rename).rejects.toThrow(StatusNotFoundError);
    });
  });
});
