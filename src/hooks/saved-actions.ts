type Listener = () => void;

const listeners = new Set<Listener>();

/** Una acción guardó algo: la copia del dispositivo quedó vieja (`08` design.md §6). */
export function notifyActionSaved(): void {
  listeners.forEach((listener) => listener());
}

/** Devuelve la función que deja de escuchar. */
export function onActionSaved(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
