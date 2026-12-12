import { describe, expect, it } from "vitest";

import {
  DefaultStatusRemovalError,
  OwnStatusRestoreError,
  StatusInUseError,
  StatusNameRequiredError,
  StatusNameTakenError,
  StatusNameTooLongError,
  StatusRemovalTargetError,
} from "@/model/status/errors";
import {
  filterableStatuses,
  moveStatus,
  planNewStatus,
  planStatusRemoval,
  removalTargets,
  restoredName,
  selectableStatuses,
  statusColorFor,
  validateStatusName,
} from "@/model/status/status-edit";
import {
  DEFAULT_STATUSES,
  findStatusByKey,
  groupStatuses,
  hasDefaultName,
  isWishlist,
  type Status,
  WISHLIST_KEY,
} from "@/model/status/status";

import { buildGame } from "../game/library-fixtures";

const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const REPLAYING: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null };

function namesOf(groups: ReturnType<typeof groupStatuses>, group: string): string[] {
  return (groups.find((view) => view.group === group)?.statuses ?? []).map(({ name }) => name);
}

function applyPositions(statuses: readonly Status[], positions: ReturnType<typeof moveStatus>): readonly Status[] {
  const byId = new Map(positions.map(({ id, position }) => [id, position]));
  return statuses.map((status) => ({ ...status, position: byId.get(status.id) ?? status.position }));
}

describe("planNewStatus", () => {
  it("Estado «Rejugando»", () => {
    const statuses = STATUSES;

    const planned = planNewStatus(statuses, "in_progress", "  Rejugando ");

    expect(planned).toEqual({ group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null });
  });

  it("en un grupo vacío va primero", () => {
    const statuses = STATUSES.filter((status) => status.group !== "finished");

    const planned = planNewStatus(statuses, "finished", "Platinado");

    expect(planned.position).toBe(1);
  });

  it("toma el color de su grupo", () => {
    const groups = ["in_progress", "not_started", "finished", "dropped"] as const;

    const colors = groups.map((group) => planNewStatus(STATUSES, group, `Nuevo ${group}`).color);

    expect(colors).toEqual(["lime", "gray", "blue", "coral"]);
  });
});

describe("statusColorFor", () => {
  it("un estado de fábrica conserva su color", () => {
    const keys = [WISHLIST_KEY, "backlog", "tried", "paused"];

    const colors = keys.map((key) => statusColorFor("not_started", key));

    expect(colors).toEqual(["amber", "gray", "violet", "green"]);
  });
});

describe("validateStatusName", () => {
  it("no distingue mayúsculas ni acentos al buscar uno repetido", () => {
    const statuses = [...STATUSES, REPLAYING];

    expect(() => validateStatusName(statuses, "rejugando")).toThrow(StatusNameTakenError);
    expect(() => validateStatusName(statuses, "jugando")).toThrow(StatusNameTakenError);
    expect(() => validateStatusName(statuses, "Lo probe")).toThrow(StatusNameTakenError);
  });

  it("deja dejar el mismo nombre al propio estado", () => {
    const statuses = [...STATUSES, REPLAYING];

    const name = validateStatusName(statuses, "rejugando", REPLAYING.id);

    expect(name).toBe("rejugando");
  });

  it("acepta 30 caracteres y rechaza 31", () => {
    const thirty = "a".repeat(30);

    const valid = validateStatusName(STATUSES, thirty);

    expect(valid).toBe(thirty);
    expect(() => validateStatusName(STATUSES, "a".repeat(31))).toThrow(StatusNameTooLongError);
  });

  it("rechaza un nombre vacío o con solo espacios", () => {
    const blank = "   ";

    const validate = () => validateStatusName(STATUSES, blank);

    expect(validate).toThrow(StatusNameRequiredError);
  });
});

describe("Renombrar «Quiero jugarlo»", () => {
  it("lo siguen encontrando por su clave y deja de mostrarse con el nombre por defecto", () => {
    const renamed = STATUSES.map((status) =>
      status.systemKey === WISHLIST_KEY ? { ...status, name: validateStatusName(STATUSES, "Lo próximo", status.id) } : status,
    );

    const found = findStatusByKey(renamed, WISHLIST_KEY);

    expect(found?.name).toBe("Lo próximo");
    expect(found && isWishlist(found)).toBe(true);
    expect(found && hasDefaultName(found)).toBe(false);
  });
});

describe("moveStatus", () => {
  it("Orden en el selector de estado", () => {
    let statuses: readonly Status[] = [...STATUSES, REPLAYING];

    statuses = applyPositions(statuses, moveStatus(statuses, REPLAYING.id, "up"));
    statuses = applyPositions(statuses, moveStatus(statuses, REPLAYING.id, "up"));

    expect(namesOf(groupStatuses(statuses), "in_progress")).toEqual(["Rejugando", "Jugando", "En pausa"]);
  });

  it("subir el primero o bajar el último no cambia nada", () => {
    const statuses = [...STATUSES, REPLAYING];

    const up = moveStatus(statuses, "playing", "up");
    const down = moveStatus(statuses, REPLAYING.id, "down");

    expect(up).toEqual([]);
    expect(down).toEqual([]);
  });

  it("solo toca su grupo y numera de nuevo las posiciones repetidas", () => {
    const statuses = STATUSES.map((status) => (status.group === "dropped" ? { ...status, position: 1 } : status));

    const positions = moveStatus(statuses, "tried", "up");

    expect(positions).toEqual([
      { id: "tried", position: 1 },
      { id: "abandoned", position: 2 },
    ]);
  });

  it("un id que no existe no cambia nada", () => {
    const statuses = STATUSES;

    const positions = moveStatus(statuses, "otro", "down");

    expect(positions).toEqual([]);
  });
});

describe("planStatusRemoval", () => {
  const TODAY = "2026-12-12";
  const byKey = (systemKey: string) => STATUSES.find((status) => status.systemKey === systemKey) as Status;
  const replayingGames = [
    buildGame({ id: "hades", title: "Hades", status: REPLAYING }),
    buildGame({ id: "celeste", title: "Celeste", status: REPLAYING }),
  ];

  it("Estado en uso", () => {
    const games = replayingGames;

    const remove = () => planStatusRemoval(REPLAYING, games, null, TODAY);

    expect(remove).toThrow(StatusInUseError);
    expect(remove).toThrow(expect.objectContaining({ params: { count: 2 } }));
  });

  it("Pasar y borrar", () => {
    const games = replayingGames;

    const moves = planStatusRemoval(REPLAYING, games, byKey("playing"), TODAY);

    expect(moves.map(({ gameId, plan }) => ({ gameId, plan }))).toEqual([
      { gameId: "hades", plan: { statusId: "playing", statusSince: TODAY, entry: { occurredOn: TODAY, fromStatusId: "rejugando", toStatusId: "playing" } } },
      { gameId: "celeste", plan: { statusId: "playing", statusSince: TODAY, entry: { occurredOn: TODAY, fromStatusId: "rejugando", toStatusId: "playing" } } },
    ]);
  });

  it("Pasar a «Abandonado»", () => {
    const games = [buildGame({ id: "gta", status: REPLAYING, manualPlayedMinutes: 840 }), buildGame({ id: "sin-horas", status: REPLAYING })];

    const moves = planStatusRemoval(REPLAYING, games, byKey("abandoned"), TODAY);

    expect(moves.map(({ plan }) => plan?.entry.playedMinutes)).toEqual([840, undefined]);
  });

  it("Estado sin juegos", () => {
    const games: never[] = [];

    const moves = planStatusRemoval(REPLAYING, games, null, TODAY);

    expect(moves).toEqual([]);
  });

  it("un estado de fábrica no se borra", () => {
    const status = STATUSES[0];

    const remove = () => planStatusRemoval(status, [], null, TODAY);

    expect(remove).toThrow(DefaultStatusRemovalError);
  });

  it.each([
    { name: "el mismo estado", target: REPLAYING },
    { name: "uno desactivado", target: { ...byKey("tried"), active: false } },
  ])("los juegos no pueden pasar a $name", ({ target }) => {
    const games = replayingGames;

    const remove = () => planStatusRemoval(REPLAYING, games, target, TODAY);

    expect(remove).toThrow(StatusRemovalTargetError);
  });

  it("pasar a «Jugado» pone «Sin fin», como si se aceptara el aviso", () => {
    const games = [buildGame({ id: "hades", status: REPLAYING })];

    const [move] = planStatusRemoval(REPLAYING, games, byKey("played"), TODAY);

    expect(move.marks).toEqual({ endless: true, hundredPercent: false });
  });
});

describe("removalTargets", () => {
  it("ofrece los activos sin el que se borra, y saca un grupo que queda vacío", () => {
    const groups = groupStatuses([...STATUSES.map((status) => (status.group === "dropped" ? { ...status, active: false } : status)), REPLAYING]);

    const targets = removalTargets(groups, REPLAYING.id);

    expect(targets.map(({ group, statuses }) => [group, statuses.map(({ name }) => name)])).toEqual([
      ["in_progress", ["Jugando", "En pausa"]],
      ["not_started", ["Quiero jugarlo", "Backlog"]],
      ["finished", ["Completado", "Jugado"]],
    ]);
  });
});

describe("restoredName", () => {
  const abandoned = STATUSES.find((status) => status.systemKey === "abandoned") as Status;

  it("Restaurar «Abandonado»", () => {
    const renamed = { ...abandoned, name: "Lo dejé" };
    const statuses = STATUSES.map((status) => (status.id === abandoned.id ? renamed : status));

    const name = restoredName(statuses, renamed);

    expect(name).toBe("Abandonado");
    expect(hasDefaultName({ ...renamed, name })).toBe(true);
  });

  it("si un estado propio ya se llama así, avisa que el nombre está repetido", () => {
    const renamed = { ...abandoned, name: "Lo dejé" };
    const own: Status = { id: "propio", group: "dropped", name: "abandonado", color: "coral", position: 3, systemKey: null };
    const statuses = [...STATUSES.map((status) => (status.id === abandoned.id ? renamed : status)), own];

    const restore = () => restoredName(statuses, renamed);

    expect(restore).toThrow(StatusNameTakenError);
  });

  it("un estado propio no tiene nombre de fábrica", () => {
    const statuses = [...STATUSES, REPLAYING];

    const restore = () => restoredName(statuses, REPLAYING);

    expect(restore).toThrow(OwnStatusRestoreError);
  });
});

describe("estados desactivados", () => {
  const tried = STATUSES.find((status) => status.systemKey === "tried") as Status;
  const withTriedOff = STATUSES.map((status) => (status.id === tried.id ? { ...status, active: false } : status));

  it("Desactivar «Lo probé»", () => {
    const groups = groupStatuses(withTriedOff);

    const forOther = selectableStatuses(groups, "backlog");
    const forHades = selectableStatuses(groups, tried.id);

    expect(namesOf(forOther, "dropped")).toEqual(["Abandonado"]);
    expect(namesOf(forHades, "dropped")).toEqual(["Abandonado", "Lo probé"]);
  });

  it("un desactivado sin juegos no está en los filtros, y con juegos sí", () => {
    const groups = groupStatuses(withTriedOff);

    const withoutGames = filterableStatuses(groups, [{ status: { id: "backlog" } }]);
    const withGames = filterableStatuses(groups, [{ status: { id: tried.id } }]);

    expect(namesOf(withoutGames, "dropped")).toEqual(["Abandonado"]);
    expect(namesOf(withGames, "dropped")).toEqual(["Abandonado", "Lo probé"]);
  });

  it("sin estado actual ofrece solo los activos", () => {
    const groups = groupStatuses(withTriedOff);

    const offered = selectableStatuses(groups);

    expect(namesOf(offered, "dropped")).toEqual(["Abandonado"]);
  });
});
