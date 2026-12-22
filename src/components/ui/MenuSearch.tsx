"use client";

import { type ReactNode, useState } from "react";

import { normalizeText } from "@/model/game/normalize-text";

import { IconField } from "./IconField";
import { SearchIcon } from "./icons";
import styles from "./MenuSearch.module.css";

/** Con más opciones que estas, el menú suma un buscador (sistema/componentes/Menu). */
export const MAX_OPTIONS_WITHOUT_SEARCH = 8;

const SEARCH_ICON_SIZE = 16;

type Searchable = Readonly<{ id: string; label: string }>;

type MenuSearchProps<Item extends Searchable> = Readonly<{
  items: readonly Item[];
  /** «Buscar tienda»: el texto de ayuda es el mismo con «…». */
  searchLabel: string;
  emptyText: string;
  children: (item: Item) => ReactNode;
}>;

/** Las opciones de un menú, con un buscador si son muchas. */
export function MenuSearch<Item extends Searchable>({ items, searchLabel, emptyText, children }: MenuSearchProps<Item>) {
  const [text, setText] = useState("");

  if (items.length <= MAX_OPTIONS_WITHOUT_SEARCH) {
    return items.map(children);
  }

  const found = items.filter(({ label }) => normalizeText(label).includes(normalizeText(text)));

  return (
    <>
      <div className={styles.search}>
        <IconField
          icon={<SearchIcon size={SEARCH_ICON_SIZE} />}
          label={searchLabel}
          placeholder={`${searchLabel}…`}
          value={text}
          onChange={setText}
        />
      </div>
      {found.length > 0 ? (
        found.map(children)
      ) : (
        <p role="status" className={styles.empty}>
          {emptyText}
        </p>
      )}
    </>
  );
}
