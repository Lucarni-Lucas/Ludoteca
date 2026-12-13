"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useRef } from "react";

import controls from "@/components/ui/controls.module.css";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { useTagEditor } from "@/hooks/use-tag-editor";
import { MAX_TAG_LENGTH } from "@/model/game/tags";

import styles from "./TagEditor.module.css";

const ICON_SIZE = 12;

type TagEditorProps = Readonly<{
  tags: readonly string[];
  /** Las que usa el usuario en algún juego: de ahí salen las sugerencias. */
  usedTags: readonly string[];
  pending: boolean;
  errorMessage: string | null;
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
  /** Sin conexión: las etiquetas se ven, pero no se agregan ni se sacan. */
  disabled?: boolean;
}>;

/**
 * Las etiquetas debajo del título, como el diseño, con «Etiqueta» para agregar, sugerencias debajo del campo y una
 * «×» por etiqueta. Las sugerencias son botones y no un `<datalist>`, que no se puede estilar (`07` design.md §10).
 */
export function TagEditor({ tags, usedTags, pending, errorMessage, onAdd, onRemove, disabled = false }: TagEditorProps) {
  const t = useTranslations("game.tags");
  const editor = useTagEditor(tags, usedTags);
  const field = useRef<HTMLInputElement>(null);

  // El campo aparece porque se tocó «Etiqueta»: el foco va ahí, sin `autoFocus`, que se dispara al montar.
  useEffect(() => {
    if (editor.open) {
      field.current?.focus();
    }
  }, [editor.open]);

  function add(name: string): void {
    if (name.trim() !== "") {
      onAdd(name);
      editor.clear();
    }
  }

  function submit(event: FormEvent): void {
    event.preventDefault();
    add(editor.text);
  }

  return (
    <div className={styles.editor}>
      <ul className={styles.list} aria-label={t("label")}>
        {tags.map((tag) => (
          <li key={tag} className={styles.tag}>
            {tag}
            <button type="button" className={styles.remove} disabled={disabled} aria-label={t("remove", { tag })} onClick={() => onRemove(tag)}>
              <CloseIcon size={ICON_SIZE} />
            </button>
          </li>
        ))}
        {editor.open ? null : (
          <li>
            <button type="button" className={styles.add} disabled={disabled} onClick={editor.start}>
              <PlusIcon size={ICON_SIZE} />
              {t("add")}
            </button>
          </li>
        )}
      </ul>
      {editor.open ? (
        <form className={styles.form} onSubmit={submit}>
          <input
            className={controls.input}
            type="text"
            aria-label={t("input")}
            maxLength={MAX_TAG_LENGTH}
            ref={field}
            value={editor.text}
            onChange={(event) => editor.setText(event.target.value)}
          />
          <button type="submit" className={controls.primary} disabled={disabled || pending || editor.text.trim() === ""}>
            {t("confirm")}
          </button>
          <button type="button" className={controls.secondary} onClick={editor.close}>
            {t("cancel")}
          </button>
        </form>
      ) : null}
      {editor.suggestions.length > 0 ? (
        <ul className={styles.list} aria-label={t("suggestions")}>
          {editor.suggestions.map((tag) => (
            <li key={tag}>
              <button type="button" className={controls.pill} disabled={disabled} onClick={() => add(tag)}>
                {tag}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </div>
  );
}
