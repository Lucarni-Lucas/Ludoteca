type ChestProps = Readonly<{ size?: number }>;

/**
 * El cofre, de la biblioteca sin juegos.
 * Copiado tal cual de design/tukiteca/assets/: sus colores son parte del dibujo (10a design.md §10).
 */
export function Chest({ size = 150 }: ChestProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="-4 -4 128 128" aria-hidden="true">
      <ellipse cx="60" cy="104" rx="44" ry="5" fill="#14151f" opacity="0.28" />
      <path d="M18 58 L18 26 L102 26 L102 58 Z" fill="#5e3c22" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M18 26 C18 14 102 14 102 26 Z" fill="#a87649" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <rect x="24" y="50" width="72" height="12" rx="4" fill="#ffe9a0" />
      <path d="M46 34 Q47.68 38.32 52 40 Q47.68 41.68 46 46 Q44.32 41.68 40 40 Q44.32 38.32 46 34 Z" fill="#ffffff" />
      <path d="M74 29 Q75.4 32.6 79 34 Q75.4 35.4 74 39 Q72.6 35.4 69 34 Q72.6 32.6 74 29 Z" fill="#ffe9a0" />
      <path d="M62 42 Q63.12 44.88 66 46 Q63.12 47.12 62 50 Q60.88 47.12 58 46 Q60.88 44.88 62 42 Z" fill="#ffffff" />
      <path d="M18 58 L102 58 L102 98 C102 101 100 103 97 103 L23 103 C20 103 18 101 18 98 Z" fill="#a87649" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M20 80 L100 80" fill="none" stroke="#7d532f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="28" y="58" width="9" height="45" fill="#ffc93c" stroke="#14151f" strokeWidth="3" />
      <rect x="83" y="58" width="9" height="45" fill="#ffc93c" stroke="#14151f" strokeWidth="3" />
      <path d="M51 60 L69 60 L69 74 C69 78 66 81 60 81 C54 81 51 78 51 74 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="60" cy="68" r="3" fill="#14151f" />
      <rect x="58.5" y="69" width="3" height="6" rx="1.5" fill="#14151f" />
      <path d="M18 58 L102 58 L102 98 C102 101 100 103 97 103 L23 103 C20 103 18 101 18 98 Z" fill="none" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
