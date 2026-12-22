import type { ReactNode } from "react";

import controls from "./controls.module.css";
import styles from "./IconField.module.css";

type IconFieldProps = Readonly<{
  icon: ReactNode;
  /** No se ve: el texto de ayuda dice lo mismo, con «…». */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}>;

/** El buscador de un menú y el filtro por título: un campo de texto con su dibujo adelante. */
export function IconField({ icon, label, placeholder, value, onChange }: IconFieldProps) {
  return (
    <label className={styles.field}>
      {icon}
      <span className={controls.visuallyHidden}>{label}</span>
      {/* type="text": el searchbox de la página es el de ¿Lo tengo?, en el encabezado. */}
      <input
        className={styles.input}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-icon-field=""
      />
    </label>
  );
}
