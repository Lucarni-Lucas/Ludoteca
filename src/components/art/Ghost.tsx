type GhostProps = Readonly<{ size?: number }>;

/**
 * El fantasma, de «Sin resultados» y de la pantalla que no existe.
 * Copiado tal cual de design/tukiteca/assets/: sus colores son parte del dibujo (10a design.md §10).
 */
export function Ghost({ size = 120 }: GhostProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="-4 -4 128 128" aria-hidden="true">
      <ellipse cx="62" cy="108" rx="28" ry="5" fill="#14151f" opacity="0.28" />
      <path d="M36 58 C28 56 22 52 16 44 M24 52 L18 56 M28 54 L26 46" fill="none" stroke="#14151f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 58 C28 56 22 52 16 44 M24 52 L18 56 M28 54 L26 46" fill="none" stroke="#7d532f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M88 58 C96 56 102 50 106 42 M98 52 L104 56 M94 55 L98 46" fill="none" stroke="#14151f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M88 58 C96 56 102 50 106 42 M98 52 L104 56 M94 55 L98 46" fill="none" stroke="#7d532f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 94 C34 52 42 22 62 22 C82 22 90 52 90 94 Q85 88 80 96 Q74 88 68 96 Q62 88 56 96 Q50 88 44 96 Q39 88 34 94 Z" fill="#f5f2e3" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M34 94 C36 86 88 86 90 94 Q85 88 80 96 Q74 88 68 96 Q62 88 56 96 Q50 88 44 96 Q39 88 34 94 Z" fill="#d6d1c0" />
      <path d="M34 94 C34 52 42 22 62 22 C82 22 90 52 90 94 Q85 88 80 96 Q74 88 68 96 Q62 88 56 96 Q50 88 44 96 Q39 88 34 94 Z" fill="none" stroke="#14151f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <ellipse cx="53" cy="50" rx="6" ry="10" fill="#4b4a55" stroke="#14151f" strokeWidth="3" />
      <ellipse cx="73" cy="50" rx="6" ry="10" fill="#4b4a55" stroke="#14151f" strokeWidth="3" />
      <ellipse cx="53" cy="52" rx="2.6" ry="5" fill="#8a8896" />
      <ellipse cx="73" cy="52" rx="2.6" ry="5" fill="#8a8896" />
    </svg>
  );
}
