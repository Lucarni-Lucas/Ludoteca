type IconProps = Readonly<{ size: number }>;

const STROKE_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function CloseIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function CheckIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS} strokeWidth={3}>
      <path d="M5 12l4 4 10-10" />
    </svg>
  );
}

export function ChevronDownIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function SortIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" />
    </svg>
  );
}

export function SelectIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  );
}

export function BackIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

export function FilterIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M4 7h16M7 12h10M10 17h4" />
    </svg>
  );
}

export function SearchIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function ClockIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function PlusIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function ImportIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M12 3v12M7 10l5 5 5-5" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

export function ArrowUpRightIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}

export function AlertIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M12 3 2 21h20L12 3z" />
      <path d="M12 10v5M12 18h.01" />
    </svg>
  );
}

export function ArrowUpIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

/** Dos hojas: las copias de un juego. */
export function CopiesIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M4 16V6a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

export function CartIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.5h7.3a2 2 0 0 0 1.9-1.4L21 8H6.2" />
      <circle cx="10" cy="20" r="1.4" />
      <circle cx="17" cy="20" r="1.4" />
    </svg>
  );
}

export function InfoIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.6v.01" />
    </svg>
  );
}

/** La estrella del puntaje: va llena, no de trazo. */
export function StarIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" />
    </svg>
  );
}

export function ArrowDownIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

/** El ojo de Escritorio-Estados: estado activo. */
export function EyeIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** El ojo tachado: estado desactivado. */
export function EyeOffIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

export function PencilIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    </svg>
  );
}

/** Las flechas en círculo de «Restaurar nombre»: vuelve el nombre de fábrica de un estado. */
export function RestoreIcon({ size }: IconProps) {
  return (
    <svg width={size} height={size} {...STROKE_PROPS}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}
