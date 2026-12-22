import type { KeyboardEvent } from "react";

/** Lo que recorren las flechas en un menú o en una lista de radios. */
export const OPTION_PROPS = { "data-option": "" } as const;
export const OPTION_SELECTOR = "[data-option]";

/** Una opción que desaparece al tocarla le pasa el foco a la de al lado o, si era la única, al buscador. */
export function passFocusOn(option: HTMLElement): void {
  const siblings = [option.nextElementSibling, option.previousElementSibling];
  const next = siblings.find((sibling) => sibling?.matches(OPTION_SELECTOR)) ?? option.parentElement?.querySelector("input");

  if (next instanceof HTMLElement) {
    next.focus();
  }
}

const STEPS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

function isNumberField(target: EventTarget): boolean {
  return target instanceof HTMLInputElement && target.type === "number";
}

/**
 * Mueve el foco con las flechas, sin elegir. Con `wrap`, del final pasa al principio; sin él, en los extremos deja
 * pasar la tecla a quien contenga la lista. En un campo de número las flechas cambian el valor y no se tocan.
 */
export function moveFocusWithArrows(event: KeyboardEvent<HTMLElement>, { wrap }: Readonly<{ wrap: boolean }>): void {
  const step = STEPS[event.key];

  if (step === undefined || event.defaultPrevented || isNumberField(event.target)) {
    return;
  }

  const options = [...event.currentTarget.querySelectorAll<HTMLElement>(OPTION_SELECTOR)];
  const current = options.findIndex((option) => option === event.target);
  const next = current === -1 ? Math.min(step, 0) : current + step;
  const target = wrap ? options.at(next % options.length) : options[next];

  if (target) {
    event.preventDefault();
    target.focus();
  }
}
