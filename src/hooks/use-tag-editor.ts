"use client";

import { useState } from "react";

import { suggestTags } from "@/model/game/tags";

/** El campo para una etiqueta nueva y sus sugerencias, que salen del modelo con lo que ya usa el usuario. */
export function useTagEditor(gameTags: readonly string[], usedTags: readonly string[]) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  return {
    open,
    text,
    setText,
    suggestions: suggestTags(usedTags, gameTags, text),
    start: () => setOpen(true),
    /** Después de agregar, el campo queda abierto y vacío para la siguiente. */
    clear: () => setText(""),
    close(): void {
      setOpen(false);
      setText("");
    },
  };
}
