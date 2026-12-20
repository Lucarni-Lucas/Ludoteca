import { readFileSync } from "node:fs";
import path from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "@/components/status/StatusBadge";
import { statusColorFor } from "@/model/status/status-edit";
import type { StatusGroup } from "@/model/status/status-group";

const tokens = readFileSync(path.resolve("src/styles/tokens.css"), "utf8");

function tokenValue(variableReference: string): string | undefined {
  const name = /var\((--[\w-]+)\)/.exec(variableReference)?.[1];
  return new RegExp(`${name}:\\s*([^;]+);`).exec(tokens)?.[1]?.toLowerCase();
}

function renderedColor(group: StatusGroup): string | undefined {
  render(<StatusBadge group={group}>Etiqueta</StatusBadge>);
  return tokenValue(screen.getByText("Etiqueta").style.getPropertyValue("--badge-color"));
}

describe("StatusBadge", () => {
  it("Color de un estado terminado", () => {
    const group: StatusGroup = "finished";

    const color = renderedColor(group);

    expect(color).toBe("#8ec5ff");
  });

  it.each([
    { group: "in_progress", description: "verde lima", expected: "#c8f25a" },
    { group: "not_started", description: "gris claro", expected: "#b4beb6" },
    { group: "dropped", description: "coral", expected: "#ff9c8a" },
  ] as const)("el grupo $group se ve en $description", ({ group, expected }) => {
    const statusGroup: StatusGroup = group;

    const color = renderedColor(statusGroup);

    expect(color).toBe(expected);
  });

  it("muestra el nombre del estado que recibe", () => {
    const label = "Completado";

    render(<StatusBadge group="finished">{label}</StatusBadge>);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("Color de «Quiero jugarlo»", () => {
    render(
      <StatusBadge group="not_started" color="amber">
        Quiero jugarlo
      </StatusBadge>,
    );

    const reference = screen.getByText("Quiero jugarlo").style.getPropertyValue("--badge-color");

    expect(tokenValue(reference)).toBe("#ffb54d");
  });

  it("«Backlog» se ve en gris", () => {
    render(
      <StatusBadge group="not_started" color="gray">
        Backlog
      </StatusBadge>,
    );

    const reference = screen.getByText("Backlog").style.getPropertyValue("--badge-color");

    expect(tokenValue(reference)).toBe("#b4beb6");
  });

  it("Color de «Lo probé»", () => {
    render(
      <>
        <StatusBadge group="dropped" color="violet">
          Lo probé
        </StatusBadge>
        <StatusBadge group="dropped" color="coral">
          Abandonado
        </StatusBadge>
      </>,
    );

    const colors = ["Lo probé", "Abandonado"].map((name) => tokenValue(screen.getByText(name).style.getPropertyValue("--badge-color")));

    expect(colors).toEqual(["#c9a7ff", "var(--color-status-dropped)"]);
  });

  it("Estado propio de Sin empezar", () => {
    render(
      <StatusBadge group="not_started" color={statusColorFor("not_started", null)}>
        Para el verano
      </StatusBadge>,
    );

    const reference = screen.getByText("Para el verano").style.getPropertyValue("--badge-color");

    expect(tokenValue(reference)).toBe("#b4beb6");
  });
});
