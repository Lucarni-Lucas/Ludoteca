type KeyProps = Readonly<{ size?: number }>;

/**
 * La llave de la pantalla de entrada.
 * Copiado tal cual de design/tukiteca/assets/: sus colores son parte del dibujo (10a design.md §10).
 */
export function Key({ size = 120 }: KeyProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="-4 -4 128 128" aria-hidden="true">
      <ellipse cx="60" cy="106" rx="40" ry="5" fill="#14151f" opacity="0.28" />
      <g transform="rotate(-28 60 64) translate(0 -4)">
        <path d="M14 60 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 Z M27 60 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fillRule="evenodd" />
        <path d="M56 54 L106 54 L106 66 L56 66 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M86 66 L94 66 L94 80 L86 80 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M98 66 L106 66 L106 86 L98 86 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M62 58 L100 58" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        <path d="M20 52 C22 46 28 42 34 42" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      </g>
    </svg>
  );
}
