type SleepingTukiProps = Readonly<{ size?: number }>;

const ASPECT_RATIO = 420 / 440;

/**
 * Tuki durmiendo en su rama, mientras carga la biblioteca.
 * Copiado tal cual de design/tukiteca/assets/: sus colores son parte del dibujo (10a design.md §10).
 */
export function SleepingTuki({ size = 120 }: SleepingTukiProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size * ASPECT_RATIO} viewBox="40 0 440 420" aria-hidden="true">
      <defs>
        <clipPath id="tb_dormido">
          <ellipse cx="200" cy="246" rx="92" ry="60" transform="rotate(-14 200 246)" fill="#000" />
        </clipPath>
        <clipPath id="th_dormido">
          <circle cx="210" cy="130" r="78" fill="#000" />
        </clipPath>
      </defs>
      <g transform="translate(40 0)">
        <path d="M70 312 C150 304 270 294 372 292 C384 292 388 314 376 316 C276 318 150 326 74 336 C60 338 58 314 70 312 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M110 318 C140 314 170 312 196 310" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M282 304 C300 302 318 302 334 302" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="379" cy="304" rx="7" ry="12" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <path d="M142 274 C136 308 128 342 120 378 Q124 392 138 388 Q144 382 148 374 Q154 388 168 386 C172 352 176 316 182 284 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M150 300 C148 324 148 348 148 368" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M164 300 C163 324 162 346 160 366" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(10 -5)">
        <rect x="192" y="292" width="13" height="28" rx="6.5" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="204" y="292" width="13" height="28" rx="6.5" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="222" y="292" width="13" height="28" rx="6.5" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="234" y="292" width="13" height="28" rx="6.5" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g transform="translate(10 26) rotate(22 210 130)">
        <g transform="rotate(-14 210 90)">
          <path d="M168 70 C154 62 146 50 144 36 C158 40 170 50 178 62 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M182 60 C174 46 172 32 178 18 C188 28 194 42 194 56 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M196 56 C196 42 202 30 214 22 C218 36 214 48 206 60 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      </g>
      <g transform="translate(10 26) rotate(22 210 130)">
        <circle cx="210" cy="130" r="78" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <ellipse cx="200" cy="246" rx="92" ry="60" transform="rotate(-14 200 246)" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(10 26) rotate(22 210 130)">
        <g transform="rotate(8 268 112)">
          <g transform="translate(268 92) scale(1.12) translate(-242 -88)">
            <path d="M252.0 134.0 C306.0 138.0 356.0 148.0 394.0 160.0 C368.0 172.0 306.0 170.0 254.0 158.0 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M356.8 149.8 C370.1 153.0 382.6 156.4 394.0 160.0 C386.2 163.6 375.2 165.9 362.1 167.1 C368.1 159.1 360.8 155.8 356.8 149.8 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M252.0 134.0 C306.0 138.0 356.0 148.0 394.0 160.0 C368.0 172.0 306.0 170.0 254.0 158.0 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M242.0 88.0 C278.0 58.0 346.0 54.0 386.0 88.0 C406.0 106.0 412.0 134.0 402.0 158.0 C378.0 144.0 316.0 134.0 252.0 134.0 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M242.0 88.0 C267.2 67.0 308.1 58.7 344.1 67.3 L338.1 83.3 C316.0 84.0 278.0 88.0 248.0 106.0 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M252.0 122.0 L252.0 134.0 C296.8 134.0 340.6 138.9 371.1 146.6 L365.1 138.6 C316.0 122.0 278.0 122.0 252.0 122.0 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M344.1 67.3 C359.5 71.0 374.0 77.8 386.0 88.0 C406.0 106.0 412.0 134.0 402.0 158.0 C394.8 153.8 384.2 150.0 371.1 146.6 C353.1 126.6 324.1 89.3 344.1 67.3 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M242.0 88.0 C278.0 58.0 346.0 54.0 386.0 88.0 C406.0 106.0 412.0 134.0 402.0 158.0 C378.0 144.0 316.0 134.0 252.0 134.0 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
            <ellipse cx="308" cy="76" rx="16" ry="5" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" transform="rotate(-8 308 76)" />
          </g>
        </g>
      </g>
      <path d="M206 196 C182 188 150 200 132 222 C118 240 112 258 112 272 Q120 282 130 272 Q138 284 148 272 Q156 282 166 268 Q176 276 182 262 C196 248 210 222 206 196 Z" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M138 246 Q146 256 154 246 Q162 256 170 244 Q178 252 186 238" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M150 222 Q158 230 166 220 Q174 228 182 218 Q190 224 196 214" fill="#fff3dc" stroke="#fff3dc" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(40 0)">
        <path d="M70 312 C150 304 270 294 372 292 C384 292 388 314 376 316 C276 318 150 326 74 336 C60 338 58 314 70 312 Z" fill="#a87649" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M110 318 C140 314 170 312 196 310" fill="none" stroke="#875a33" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M282 304 C300 302 318 302 334 302" fill="none" stroke="#875a33" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="379" cy="304" rx="7" ry="12" fill="#c99a6a" stroke="#14151f" strokeWidth="4" />
      </g>
      <path d="M142 274 C136 308 128 342 120 378 Q124 392 138 388 Q144 382 148 374 Q154 388 168 386 C172 352 176 316 182 284 Z" fill="#262a3d" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M150 300 C148 324 148 348 148 368" fill="none" stroke="#1c1f2e" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M164 300 C163 324 162 346 160 366" fill="none" stroke="#1c1f2e" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(10 -5)">
        <rect x="192" y="292" width="13" height="28" rx="6.5" fill="#8fb6e6" stroke="#14151f" strokeWidth="4" />
        <rect x="204" y="292" width="13" height="28" rx="6.5" fill="#8fb6e6" stroke="#14151f" strokeWidth="4" />
        <rect x="222" y="292" width="13" height="28" rx="6.5" fill="#8fb6e6" stroke="#14151f" strokeWidth="4" />
        <rect x="234" y="292" width="13" height="28" rx="6.5" fill="#8fb6e6" stroke="#14151f" strokeWidth="4" />
      </g>
      <g transform="translate(10 26) rotate(22 210 130)">
        <g transform="rotate(-14 210 90)">
          <path d="M168 70 C154 62 146 50 144 36 C158 40 170 50 178 62 Z" fill="#262a3d" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M182 60 C174 46 172 32 178 18 C188 28 194 42 194 56 Z" fill="#262a3d" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M196 56 C196 42 202 30 214 22 C218 36 214 48 206 60 Z" fill="#262a3d" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      </g>
      <g transform="translate(10 26) rotate(22 210 130)">
        <circle cx="210" cy="130" r="78" fill="#14151f" stroke="#14151f" strokeWidth="10" strokeLinejoin="round" />
      </g>
      <ellipse cx="200" cy="246" rx="92" ry="60" transform="rotate(-14 200 246)" fill="#14151f" stroke="#14151f" strokeWidth="10" strokeLinejoin="round" />
      <g transform="translate(10 26) rotate(22 210 130)">
        <circle cx="210" cy="130" r="78" fill="#262a3d" />
      </g>
      <ellipse cx="200" cy="246" rx="92" ry="60" transform="rotate(-14 200 246)" fill="#262a3d" />
      <g clipPath="url(#tb_dormido)">
        <path d="M108 226 C112 262 134 290 172 302 L150 330 L90 300 Z" fill="#1c1f2e" />
        <circle cx="152" cy="164" r="40" fill="#1c1f2e" opacity="0.0" />
        <path d="M276 82 C262 64 230 58 208 70 C186 82 180 108 186 134 C192 164 202 196 216 222 Q226 234 236 224 Q246 236 256 224 Q266 236 276 222 Q286 232 296 220 L330 216 L330 60 Z" fill="#fff3dc" />
        <path d="M216 222 Q226 234 236 224 Q246 236 256 224 Q266 236 276 222 Q286 232 296 220 L330 216 L330 244 L298 246 Q288 258 278 248 Q268 260 258 248 Q248 260 238 248 Q228 258 220 244 C212 236 210 228 216 222 Z" fill="#ffc93c" />
        <g transform="translate(6 18) rotate(8 220 270)">
          <path d="M168 276 C204 274 240 262 268 240 L275 249 C246 272 208 284 170 286 Z" fill="#e5483a" />
          <path d="M170 286 C208 284 248 272 275 249 L282 258 C254 282 212 294 172 296 Z" fill="#b79cff" />
        </g>
      </g>
      <g transform="translate(10 26) rotate(22 210 130)">
        <g clipPath="url(#th_dormido)">
          <path d="M276 82 C262 64 230 58 208 70 C186 82 180 108 186 134 C192 164 202 196 216 222 Q226 234 236 224 Q246 236 256 224 Q266 236 276 222 Q286 232 296 220 L330 216 L330 60 Z" fill="#fff3dc" />
          <path d="M216 222 Q226 234 236 224 Q246 236 256 224 Q266 236 276 222 Q286 232 296 220 L330 216 L330 244 L298 246 Q288 258 278 248 Q268 260 258 248 Q248 260 238 248 Q228 258 220 244 C212 236 210 228 216 222 Z" fill="#ffc93c" />
        </g>
      </g>
      <path d="M206 196 C182 188 150 200 132 222 C118 240 112 258 112 272 Q120 282 130 272 Q138 284 148 272 Q156 282 166 268 Q176 276 182 262 C196 248 210 222 206 196 Z" fill="#3a4562" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M138 246 Q146 256 154 246 Q162 256 170 244 Q178 252 186 238" fill="none" stroke="#2e3750" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M150 222 Q158 230 166 220 Q174 228 182 218 Q190 224 196 214" fill="none" stroke="#2e3750" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(10 26) rotate(22 210 130)">
        <circle cx="232" cy="112" r="24" fill="#7cc8ff" stroke="#14151f" strokeWidth="4" />
        <path d="M220 110 Q233 122 246 110" stroke="#14151f" strokeWidth="5.5" fill="none" strokeLinecap="round" />
        <g transform="rotate(8 268 112)">
          <g transform="translate(268 92) scale(1.12) translate(-242 -88)">
            <path d="M252.0 134.0 C306.0 138.0 356.0 148.0 394.0 160.0 C368.0 172.0 306.0 170.0 254.0 158.0 Z" fill="#ffc93c" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M356.8 149.8 C370.1 153.0 382.6 156.4 394.0 160.0 C386.2 163.6 375.2 165.9 362.1 167.1 C368.1 159.1 360.8 155.8 356.8 149.8 Z" fill="#1b1d2a" />
            <path d="M252.0 134.0 C306.0 138.0 356.0 148.0 394.0 160.0 C368.0 172.0 306.0 170.0 254.0 158.0 Z" fill="none" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M242.0 88.0 C278.0 58.0 346.0 54.0 386.0 88.0 C406.0 106.0 412.0 134.0 402.0 158.0 C378.0 144.0 316.0 134.0 252.0 134.0 Z" fill="#ff9f1c" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M242.0 88.0 C267.2 67.0 308.1 58.7 344.1 67.3 L338.1 83.3 C316.0 84.0 278.0 88.0 248.0 106.0 Z" fill="#ffc93c" />
            <path d="M252.0 122.0 L252.0 134.0 C296.8 134.0 340.6 138.9 371.1 146.6 L365.1 138.6 C316.0 122.0 278.0 122.0 252.0 122.0 Z" fill="#f06a2e" />
            <path d="M344.1 67.3 C359.5 71.0 374.0 77.8 386.0 88.0 C406.0 106.0 412.0 134.0 402.0 158.0 C394.8 153.8 384.2 150.0 371.1 146.6 C353.1 126.6 324.1 89.3 344.1 67.3 Z" fill="#1b1d2a" />
            <path d="M242.0 88.0 C278.0 58.0 346.0 54.0 386.0 88.0 C406.0 106.0 412.0 134.0 402.0 158.0 C378.0 144.0 316.0 134.0 252.0 134.0 Z" fill="none" stroke="#14151f" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            <ellipse cx="308" cy="76" rx="16" ry="5" fill="#ffffff" opacity="0.55" transform="rotate(-8 308 76)" />
          </g>
        </g>
      </g>
      <path d="M112 86 h18 l-18 18 h18" fill="none" stroke="#fff3dc" strokeWidth="15.9" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M112 86 h18 l-18 18 h18" fill="none" stroke="#14151f" strokeWidth="9.9" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M136 60 h13 l-13 13 h13" fill="none" stroke="#fff3dc" strokeWidth="13.2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M136 60 h13 l-13 13 h13" fill="none" stroke="#14151f" strokeWidth="7.2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M154 40 h9 l-9 9 h9" fill="none" stroke="#fff3dc" strokeWidth="10.9" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M154 40 h9 l-9 9 h9" fill="none" stroke="#14151f" strokeWidth="5.0" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
