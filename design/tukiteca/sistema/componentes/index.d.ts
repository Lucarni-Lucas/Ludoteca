/** El botón de Tukiteca: un verbo que dice qué hace. Ver components/Button/README.md. */
export interface ButtonProps {
  /** primary: la acción principal, una por pantalla. secondary: la alternativa. action: las de una barra.
   *  danger: confirmar algo que no se puede deshacer. text: acciones chicas. icon: solo ícono, con aria-label. */
  variant?: "primary" | "secondary" | "action" | "danger" | "text" | "icon";
  /** danger: texto rojo en un botón de barra que abre una confirmación. accent: texto verde en un botón de texto. */
  tone?: "default" | "danger" | "accent";
  /** sm 36 px (barras de PC), md 40 px (PC), lg 48 px (celu). */
  size?: "sm" | "md" | "lg";
  /** Nombre del ícono, a la izquierda del texto. */
  icon?: string;
  /** Muestra la flecha: el botón abre un menú. */
  menu?: boolean;
  disabled?: boolean;
  /** Obligatorio cuando variant es "icon". */
  "aria-label"?: string;
  /** El texto: un verbo con su objeto. */
  children?: string;
}

/** La etiqueta del estado de un juego. Ver components/StatusBadge/README.md. */
export interface StatusBadgeProps {
  /** Uno de los estados de fábrica, que define el color. */
  status?: "playing" | "paused" | "wishlist" | "backlog" | "completed" | "played" | "abandoned" | "tried";
  /** Para un estado propio: su grupo, que define el color. Va status o group, no los dos. */
  group?: "in-progress" | "not-started" | "finished" | "dropped";
  /** El nombre que eligió el usuario, si lo renombró o es uno propio. */
  label?: string;
  /** Agrega «· 100%» después del nombre. */
  hundred?: boolean;
  /** md 24 px (PC), sm 22 px (filas del celu). */
  size?: "sm" | "md";
}

/** Opciones que se excluyen entre sí, en una píldora. Ver components/SegmentedControl/README.md. */
export interface SegmentedControlProps {
  /** Las opciones, con su punto y su contador si van. */
  options: { label: string; dot?: string; count?: number }[];
  /** El índice de la opción elegida: siempre hay una. */
  selected: number;
  /** Qué elige, para lectores de pantalla («Grupo de estados»). */
  "aria-label": string;
  /** En el celu: las opciones reparten el ancho y miden 40 px. */
  fullWidth?: boolean;
}

/** Un filtro con menú o una opción que se prende y se apaga. Ver components/Chip/README.md. */
export interface ChipProps {
  /** El texto. Un filtro activo dice qué filtra: «Tienda: Steam», «Tienda · 3». */
  children: string;
  /** Muestra la flecha y abre un menú. */
  menu?: boolean;
  selected?: boolean;
  /** md 36 px; sm 32 px (los estados de un grupo). */
  size?: "sm" | "md";
  /** Color del punto: un token de estado, como "status-dropped". */
  dot?: string;
  count?: number;
}

/** Una casilla para elegir. Ver components/Checkbox/README.md. */
export interface CheckboxProps {
  checked: boolean;
  disabled?: boolean;
  /** 20 (menús de PC), 22 (hojas del celu), 24 (lista del celu), 28 (sobre una portada). */
  size?: 20 | 22 | 24 | 28;
  /** Sobre una portada: borde claro sobre un velo oscuro. */
  onCover?: boolean;
  /** El texto de la fila; toda la fila se toca. */
  label?: string;
}

/** Una opción de una lista en la que se elige una sola. Ver components/Radio/README.md. */
export interface RadioProps {
  checked: boolean;
  label: string;
}

/** La portada de un juego en 3:4. Ver components/GameCover/README.md. */
export interface GameCoverProps {
  title: string;
  /** La imagen; sin imagen (o si falla), las iniciales sobre el tono que sale del título. */
  coverUrl?: string | null;
  /** El puntaje de 0 a 10, abajo a la izquierda. */
  score?: number | null;
  /** «Quiero jugarlo» sin copias: borde punteado. */
  notOwned?: boolean;
  hidden?: boolean;
  /** Al seleccionar: undefined (no se selecciona), false (sin elegir) o true (elegido). */
  selected?: boolean;
  size?: "grid" | "row" | "small";
}

/** Un juego en la grilla de PC. Ver components/GameCard/README.md. */
export interface GameCardProps {
  title: string;
  coverUrl?: string | null;
  score?: number | null;
  /** Horas jugadas; 0 o null: «Sin empezar». */
  hours?: number | null;
  status: StatusBadgeProps;
  /** «GOG», «2 copias», «Sin copias» o «Ya no lo tenés». */
  copies: string;
  marks?: ("A MANO" | "OCULTO")[];
  /** Muestra el carrito: dónde comprarlo. */
  buy?: boolean;
  /** Muestra la «i»: por qué lo dejaste. */
  abandonNote?: boolean;
  selected?: boolean;
}

/** Un juego en la lista del celu. Mismas props que GameCard. Ver components/GameRow/README.md. */
export type GameRowProps = GameCardProps;

/** Una marca chica en mayúsculas. Ver components/Mark/README.md. */
export interface MarkProps {
  children: "A MANO" | "OCULTO" | "TUYO";
}

/** Un campo para escribir. Ver components/TextField/README.md. */
export interface TextFieldProps {
  /** La etiqueta, visible o solo para lectores de pantalla. */
  label: string;
  /** El texto de ayuda, terminado en «…». */
  placeholder?: string;
  icon?: "search" | "filter" | "tag";
  /** bar: 40 px, dentro de una barra de PC. default: 44 px. */
  size?: "bar" | "default";
  /** «×» para borrar, o una acción de texto como «Agregar». */
  trailing?: "clear" | { action: string };
  value?: string;
}

/** Una ventana encima de la pantalla. Ver components/Dialog/README.md. */
export interface DialogProps {
  /** confirm: una pregunta que no se cierra tocando el velo. list: una lista, con la «×». */
  kind: "confirm" | "list";
  title: string;
  /** Al abrir, el foco va al botón más seguro. */
  actions?: ButtonProps[];
  onClose: () => void;
}

/** La hoja del celu. Ver components/Sheet/README.md. */
export interface SheetProps {
  title: string;
  /** full: hasta debajo de la barra de arriba (Filtros). auto: lo que ocupe el contenido. */
  height?: "full" | "auto";
  /** Las acciones fijas de abajo; la principal ocupa el resto del ancho. */
  actions?: ButtonProps[];
  onClose: () => void;
}

/** La ventanita que abre un botón o un filtro en PC. Ver components/Menu/README.md. */
export interface MenuProps {
  title?: string;
  /** Con más de 8 opciones, arriba va un buscador. */
  searchable?: boolean;
  onClose: () => void;
}

/** El aviso después de una acción. Ver components/Toast/README.md. */
export interface ToastProps {
  /** Qué pasó, en pasado y con números. */
  message: string;
  /** Muestra «Deshacer». */
  onUndo?: () => void;
}

/** Un aviso que se queda mientras dura la situación. Ver components/Notice/README.md. */
export interface NoticeProps {
  /** inline: una tarjeta en el contenido. band: la franja de arriba (sin conexión). */
  kind: "inline" | "band";
  message: string;
  action?: string;
}

/** Lo que se ve cuando no hay nada para mostrar. Ver components/EmptyState/README.md. */
export interface EmptyStateProps {
  /** Un dibujo del grupo «Detalles», como "cofre.svg" o "fantasma.svg". */
  illustration: string;
  message: string;
  actions?: ButtonProps[];
}

/** Mientras carga. Ver components/Skeleton/README.md. */
export interface SkeletonProps {
  layout: "grid" | "list";
  /** «Consejo: …». */
  tip?: string;
}
