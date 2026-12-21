/**
 * jsdom no tiene la API de popover. Este ayudante hace lo mínimo que usa la app: abrir y cerrar desde el botón, uno
 * por vez, cerrar tocando afuera o con Escape y devolver el foco. El comportamiento real lo prueban los e2e.
 */
const OPEN_ATTRIBUTE = "data-test-popover-open";
const OPEN_PSEUDO_CLASS = ":popover-open";

type ToggleState = "open" | "closed";

function opened(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[${OPEN_ATTRIBUTE}]`)];
}

function notify(element: HTMLElement, newState: ToggleState): void {
  element.dispatchEvent(Object.assign(new Event("toggle"), { newState, oldState: newState === "open" ? "closed" : "open" }));
}

/** `beforeEach(installPopover)`: lo que devuelve lo saca después de cada test. */
export function installPopover(): () => void {
  const previousFocus = new WeakMap<HTMLElement, Element | null>();
  const originalMatches = Element.prototype.matches;
  const style = document.createElement("style");

  function hide(element: HTMLElement): void {
    if (!element.hasAttribute(OPEN_ATTRIBUTE)) {
      return;
    }

    const hadFocus = element.contains(document.activeElement);
    element.removeAttribute(OPEN_ATTRIBUTE);
    element.style.display = "";
    notify(element, "closed");

    if (hadFocus) {
      (previousFocus.get(element) as HTMLElement | null)?.focus();
    }
  }

  function show(element: HTMLElement): void {
    opened()
      .filter((other) => !other.contains(element))
      .forEach(hide);
    previousFocus.set(element, document.activeElement);
    element.setAttribute(OPEN_ATTRIBUTE, "");
    element.style.display = "block";
    notify(element, "open");
  }

  function onClick(event: MouseEvent): void {
    const target = event.target as Element;
    const button = target.closest<HTMLButtonElement>("button[popovertarget]");
    const popover = document.getElementById(button?.getAttribute("popovertarget") ?? "");

    opened()
      .filter((element) => !element.contains(target) && element !== popover)
      .forEach(hide);

    if (!button || !popover || event.defaultPrevented) {
      return;
    }

    if (!popover.hasAttribute(OPEN_ATTRIBUTE)) {
      show(popover);
    } else if (button.getAttribute("popovertargetaction") !== "show") {
      hide(popover);
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    const last = opened().at(-1);

    if (event.key === "Escape" && last) {
      hide(last);
    }
  }

  // jsdom no recalcula un selector por atributo: cerrado lo esconde la hoja de estilos y abierto lo muestra el inline.
  style.textContent = "[popover] { display: none; }";
  document.head.append(style);
  HTMLElement.prototype.showPopover = function showPopover() {
    show(this);
  };
  HTMLElement.prototype.hidePopover = function hidePopover() {
    hide(this);
  };
  Element.prototype.matches = function matches(this: Element, selector: string) {
    return originalMatches.call(this, selector.replace(OPEN_PSEUDO_CLASS, `[${OPEN_ATTRIBUTE}]`));
  } as typeof originalMatches;
  window.addEventListener("click", onClick);
  window.addEventListener("keydown", onKeyDown);

  return () => {
    window.removeEventListener("click", onClick);
    window.removeEventListener("keydown", onKeyDown);
    Element.prototype.matches = originalMatches;
    Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
    style.remove();
  };
}
