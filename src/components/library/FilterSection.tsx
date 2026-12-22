import type { ReactNode } from "react";

import type { HelpText } from "@/components/ui/help-texts";
import { HelpTip } from "@/components/ui/HelpTip";

import styles from "./FilterSection.module.css";

/** `menu`, filas dentro del menú de un filtro en la PC; `sheet`, chips en la hoja del celu. */
export type FilterAspect = "menu" | "sheet";

type FilterSectionProps = Readonly<{
  aspect: FilterAspect;
  title: string;
  help?: HelpText;
  children: ReactNode;
}>;

/** Un filtro con su pregunta: el mismo en el menú de la PC y en la hoja del celu (`10b1` design.md §2). */
export function FilterSection({ aspect, title, help, children }: FilterSectionProps) {
  // En la hoja, el h2 es «Filtros»; el menú no tiene otro título.
  const Heading = aspect === "sheet" ? "h3" : "h2";

  return (
    <section className={`${styles.section} ${styles[aspect]}`}>
      <span className={styles.heading}>
        <Heading className={styles.title}>{title}</Heading>
        {help ? <HelpTip help={help} /> : null}
      </span>
      {children}
    </section>
  );
}
