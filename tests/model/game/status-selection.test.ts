import { describe, expect, it } from "vitest";

import { filterLibrary, NO_FILTERS } from "@/model/game/filters";
import {
  isStatusSelected,
  NO_STATUS_SELECTION,
  offeredStatuses,
  openGroupOf,
  openStatusGroup,
  removeSelected,
  selectedElsewhere,
  type StatusSelection,
  toggleOpenStatus,
  toggleStatusInSheet,
  toggleWholeGroup,
} from "@/model/game/status-selection";
import { countLibraryOptions } from "@/model/game/summary";
import { STATUS_GROUPS } from "@/model/status/status-group";

import { buildGame, statusByKey, STATUSES } from "./library-fixtures";

const GROUPS = STATUS_GROUPS.map((group) => ({ group, statuses: STATUSES.filter((status) => status.group === group) }));
const GAMES = STATUSES.map((status) => buildGame({ id: status.id, title: status.name, status }));

const TRIED = statusByKey("tried");
const PAUSED = statusByKey("paused");
const PLAYING = statusByKey("playing");

function statusesShown({ statusIds, groups }: StatusSelection): string[] {
  return filterLibrary(GAMES, { ...NO_FILTERS, statusIds, groups }).map(({ title }) => title);
}

describe("estados de varios grupos", () => {
  it("Estados de dos grupos", () => {
    const tried = toggleOpenStatus(openStatusGroup(NO_STATUS_SELECTION, "dropped", GROUPS), TRIED);

    const selection = toggleOpenStatus(openStatusGroup(tried, "in_progress", GROUPS), PAUSED);

    expect(statusesShown(selection)).toEqual(["En pausa", "Lo probé"]);
    expect(selectedElsewhere(selection, GROUPS)).toEqual([{ kind: "status", status: TRIED }]);
  });

  it("Abrir otro grupo con un estado elegido", () => {
    const tried: StatusSelection = { statusIds: ["tried"], groups: [], openGroup: "dropped" };

    const selection = openStatusGroup(tried, "in_progress", GROUPS);

    expect(openGroupOf(selection, GROUPS)).toBe("in_progress");
    expect(statusesShown(selection)).toEqual(["Lo probé"]);
  });

  it("Sacar un estado de otro grupo", () => {
    const both: StatusSelection = { statusIds: ["tried", "paused"], groups: [], openGroup: "in_progress" };

    const selection = removeSelected(both, { kind: "status", status: TRIED }, GROUPS);

    expect(statusesShown(selection)).toEqual(["En pausa"]);
    expect(selection.openGroup).toBe("in_progress");
  });

  it("Cambiar de grupo sin estados elegidos", () => {
    const dropped = openStatusGroup(NO_STATUS_SELECTION, "dropped", GROUPS);

    const selection = openStatusGroup(dropped, "in_progress", GROUPS);

    expect(selection).toEqual({ statusIds: [], groups: ["in_progress"], openGroup: "in_progress" });
  });

  it("Sumar un grupo entero", () => {
    const tried: StatusSelection = { statusIds: ["tried"], groups: [], openGroup: "in_progress" };

    const selection = toggleWholeGroup(tried, "in_progress", GROUPS);

    expect(statusesShown(selection)).toEqual(["Jugando", "En pausa", "Lo probé"]);
  });

  it("Volver a Todos: sin nada elegido, ningún grupo está abierto", () => {
    const selection = NO_STATUS_SELECTION;

    const open = openGroupOf(selection, GROUPS);

    expect(open).toBeNull();
    expect(statusesShown(selection)).toHaveLength(STATUSES.length);
  });

  it("sumar el grupo entero saca sus estados sueltos y deja los de otros grupos", () => {
    const some: StatusSelection = { statusIds: ["paused", "tried"], groups: [], openGroup: "in_progress" };

    const selection = toggleWholeGroup(some, "in_progress", GROUPS);

    expect(selection).toEqual({ statusIds: ["tried"], groups: ["in_progress"], openGroup: "in_progress" });
  });

  it("tocar un estado de un grupo entero deja solo ese estado", () => {
    const whole: StatusSelection = { statusIds: [], groups: ["in_progress"], openGroup: "in_progress" };

    const selection = toggleOpenStatus(whole, PLAYING);

    expect(selection).toEqual({ statusIds: ["playing"], groups: [], openGroup: "in_progress" });
  });

  it("sacar el último estado deja entero el grupo abierto", () => {
    const paused: StatusSelection = { statusIds: ["paused"], groups: [], openGroup: "in_progress" };

    const selection = toggleOpenStatus(paused, PAUSED);

    expect(selection).toEqual({ statusIds: [], groups: ["in_progress"], openGroup: "in_progress" });
  });

  it("sacar lo último de «También» deja entero el grupo abierto", () => {
    const tried: StatusSelection = { statusIds: ["tried"], groups: [], openGroup: "in_progress" };

    const selection = removeSelected(tried, { kind: "status", status: TRIED }, GROUPS);

    expect(selection).toEqual({ statusIds: [], groups: ["in_progress"], openGroup: "in_progress" });
  });

  it("un grupo entero de otro lado va a «También» y se saca de una vez", () => {
    const both: StatusSelection = { statusIds: ["paused"], groups: ["dropped"], openGroup: "in_progress" };

    const elsewhere = selectedElsewhere(both, GROUPS);

    expect(elsewhere).toEqual([{ kind: "group", group: "dropped" }]);
    expect(statusesShown(removeSelected(both, elsewhere[0], GROUPS))).toEqual(["En pausa"]);
  });

  it("dos grupos enteros: abrir un tercero no cambia la lista", () => {
    const both: StatusSelection = { statusIds: [], groups: ["dropped", "in_progress"], openGroup: "dropped" };

    const selection = openStatusGroup(both, "finished", GROUPS);

    expect(selection).toEqual({ ...both, openGroup: "finished" });
  });
});

describe("el grupo abierto de un link de antes", () => {
  it.each<[string, StatusSelection, string | null]>([
    ["un grupo entero", { statusIds: ["tried"], groups: ["finished"] }, "finished"],
    ["un estado suelto", { statusIds: ["tried"], groups: [] }, "dropped"],
    ["un estado que ya no existe", { statusIds: ["borrado"], groups: [] }, null],
  ])("sale de %s", (_, selection, expected) => {
    const groups = GROUPS;

    const open = openGroupOf(selection, groups);

    expect(open).toBe(expected);
  });
});

describe("los estados en la hoja del celu", () => {
  it("un grupo entero se ve con todos sus estados elegidos", () => {
    const whole: StatusSelection = { statusIds: [], groups: ["in_progress"] };

    const selected = STATUSES.filter((status) => isStatusSelected(whole, status));

    expect(selected.map(({ id }) => id)).toEqual(["playing", "paused"]);
  });

  it("tocar uno lo saca y deja los demás del grupo", () => {
    const whole: StatusSelection = { statusIds: ["tried"], groups: ["in_progress"], openGroup: "in_progress" };

    const selection = toggleStatusInSheet(whole, PAUSED, GROUPS);

    expect(selection).toEqual({ statusIds: ["tried", "playing"], groups: [] });
  });

  it("Varios estados: suma de cualquier grupo", () => {
    const paused: StatusSelection = { statusIds: ["paused"], groups: [] };

    const selection = toggleStatusInSheet(paused, TRIED, GROUPS);

    expect(selection).toEqual({ statusIds: ["paused", "tried"], groups: [] });
  });
});

describe("offeredStatuses", () => {
  it("no ofrece los estados sin juegos, salvo los elegidos", () => {
    const counts = countLibraryOptions([buildGame({ status: PLAYING })], "exclude");

    const offered = offeredStatuses(GROUPS, counts, { statusIds: ["tried"], groups: [] });

    expect(offered.map(({ statuses }) => statuses.map(({ id }) => id))).toEqual([["playing"], [], [], ["tried"]]);
  });
});
