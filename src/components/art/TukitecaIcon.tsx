type TukitecaIconProps = Readonly<{ size?: number }>;

/**
 * El ícono de Tukiteca: el cofre sobre el lima.
 * Copiado tal cual de design/tukiteca/assets/: sus colores son parte del dibujo (10a design.md §10).
 */
export function TukitecaIcon({ size = 36 }: TukitecaIconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" rx="44" fill="#c8f25a" />
      <g transform="translate(0 -10)">
        <path d="M44 120 L44 96 L156 96 L156 120 Z" fill="#5e3c22" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" />
        <path d="M44 98 C44 84 156 84 156 98 Z" fill="#a87649" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" />
        <g transform="rotate(-20 78 115.0)">
          <rect x="59.0" y="61.0" width="38" height="54" rx="7" fill="#8ec5ff" stroke="#14151f" strokeWidth="5" />
          <rect x="66.0" y="69.0" width="24" height="21" rx="3" fill="#14151f" opacity="0.22" />
          <rect x="66.0" y="94" width="17" height="5" rx="2.5" fill="#14151f" opacity="0.22" />
        </g>
        <g transform="rotate(20 122 115.0)">
          <rect x="103.0" y="61.0" width="38" height="54" rx="7" fill="#b79cff" stroke="#14151f" strokeWidth="5" />
          <rect x="110.0" y="69.0" width="24" height="21" rx="3" fill="#14151f" opacity="0.22" />
          <rect x="110.0" y="94" width="17" height="5" rx="2.5" fill="#14151f" opacity="0.22" />
        </g>
        <g transform="rotate(0 100 109.0)">
          <rect x="80.0" y="51.0" width="40" height="58" rx="7" fill="#e5483a" stroke="#14151f" strokeWidth="5" />
          <rect x="87.0" y="59.0" width="26" height="22" rx="3" fill="#14151f" opacity="0.22" />
          <rect x="87.0" y="87" width="18" height="5" rx="2.5" fill="#14151f" opacity="0.22" />
        </g>
        <path d="M40 118 L160 118 L160 160 C160 164 157 167 153 167 L47 167 C43 167 40 164 40 160 Z" fill="#a87649" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" />
        <path d="M43 142 L157 142" stroke="#7d532f" strokeWidth="4" />
        <rect x="54" y="118" width="12" height="49" fill="#ffc93c" stroke="#14151f" strokeWidth="4" />
        <rect x="134" y="118" width="12" height="49" fill="#ffc93c" stroke="#14151f" strokeWidth="4" />
        <path d="M89 120 L111 120 L111 136 C111 141 106 145 100 145 C94 145 89 141 89 136 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="4" />
        <circle cx="100" cy="130" r="3.6" fill="#14151f" />
        <rect x="98.2" y="131" width="3.6" height="7" rx="1.8" fill="#14151f" />
        <path d="M40 118 L160 118 L160 160 C160 164 157 167 153 167 L47 167 C43 167 40 164 40 160 Z" fill="none" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
