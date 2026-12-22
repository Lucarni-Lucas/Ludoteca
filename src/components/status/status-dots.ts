import type { StatusColor } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

/** El de «Sin empezar» es naranja aunque sus estados propios sigan en gris (`10b1` design.md §1). */
export const GROUP_DOTS: Readonly<Record<StatusGroup, string>> = {
  in_progress: "var(--status-playing)",
  not_started: "var(--status-wish)",
  finished: "var(--status-finished)",
  dropped: "var(--status-dropped)",
};

export function statusDot(color: StatusColor): string {
  return `var(--color-status-${color})`;
}
