type SlimeProps = Readonly<{ size?: number }>;

/**
 * El slime con su boomerang, de la pantalla que no existe.
 * Copiado tal cual de design/tukiteca/assets/: sus colores son parte del dibujo (10a design.md §10).
 */
export function Slime({ size = 120 }: SlimeProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="-4 -4 128 128" aria-hidden="true">
      <ellipse cx="56" cy="106" rx="38" ry="5" fill="#14151f" opacity="0.28" />
      <path d="M18 102 C18 66 34 48 56 48 C78 48 94 66 94 102 Z" fill="#4a85e6" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M20 92 C30 96 82 96 92 92 L94 102 L18 102 Z" fill="#2f62c3" />
      <path d="M18 102 C18 66 34 48 56 48 C78 48 94 66 94 102 Z" fill="none" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <ellipse cx="38" cy="64" rx="8" ry="5" fill="#f5f2e3" transform="rotate(-30 38 64)" />
      <ellipse cx="48" cy="78" rx="3.6" ry="6" fill="#14151f" />
      <ellipse cx="64" cy="78" rx="3.6" ry="6" fill="#14151f" />
      <g transform="translate(64 4) rotate(-14 24 28) scale(1.05)">
        <path d="M2 26 C4 10 20 2 40 4 C46 4 48 14 42 17 C30 17 22 21 19 28 C22 34 30 39 42 39 C48 41 46 52 40 52 C20 54 4 44 2 26 Z" fill="#cc3a3a" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M2 26 C4 10 20 2 40 4 C46 4 48 14 42 17 C30 17 22 21 19 28 C12 28 6 27 2 26 Z" fill="#ff9f1c" />
        <path d="M2 26 C4 10 20 2 40 4 C46 4 48 14 42 17 C30 17 22 21 19 28 C22 34 30 39 42 39 C48 41 46 52 40 52 C20 54 4 44 2 26 Z" fill="none" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M12 10 C18 7 26 6 34 6" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        <ellipse cx="11" cy="20" rx="2.6" ry="4" fill="#14151f" />
        <ellipse cx="19" cy="16" rx="2.6" ry="4" fill="#14151f" />
      </g>
      <path d="M52 40 C54 30 58 24 64 20" fill="none" stroke="#14151f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
      <path d="M50 50 C50 44 52 40 56 36" fill="none" stroke="#14151f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
    </svg>
  );
}
