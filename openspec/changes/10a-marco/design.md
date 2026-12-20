# Design

## Context

El porqué está en `proposal.md`. Acá va cómo está hoy el marco y qué condiciona el cambio.

**El marco de hoy (`01` a `09`):**

- `components/layout/TopNav.tsx` es la barra de PC y se ve desde 768 px. Trae el logo de tres libros (`LogoIcon`), las secciones Biblioteca, ¿Lo tengo?, Suscripciones y Tiendas, el buscador (oculto en «¿Lo tengo?»), «Agregar juego» y el círculo con la inicial (`SettingsAvatar`).
- `BottomNav.tsx` es la barra del celu (menos de 768 px), con las mismas cuatro secciones. En el celu no hay barra de arriba: cada pantalla pone su título con `PageHeader`, que en angosto suma el círculo con la inicial. Mis juegos suma el «+» (`AddGameShortcut`).
- `sections.ts` decide la sección marcada y si se marca Ajustes. Hoy `/import` cuenta como Ajustes, y `SettingsNav` ofrece «Importar» como cuarta opción.
- La inicial viaja desde `model/account/avatar.ts`. La calcula cada página y la recibe cada pantalla por props; también va en la copia sin conexión (`OfflineSnapshot.avatarInitial`).
- `styles/tokens.css` tiene la paleta vieja con nombres `--color-*`. La usan casi 100 archivos. Las letras son Space Grotesk, Inter y JetBrains Mono (`next/font`), y en las pantallas hay unos 50 cortes en 768 px.
- El nombre «Ludoteca» está en `app-icon.tsx` (`APP_NAME`, que usan el manifest y la metadata), en `Logo.tsx`, en el título de respaldo de las notificaciones (`sw-push.ts`) y en 8 textos de cada catálogo. Los íconos de la app instalada se dibujan con `ImageResponse` a partir de `LogoIcon`.

**Ya hecho antes de esta etapa:** `openspec/config.yaml` nombra `design/tukiteca/` y las etapas 10a a 10d, y `docs/decisiones.md` §5 dice que a Importar se llega desde la navegación y nombra los colores del sistema nuevo. No hace falta tocarlos.

**Condiciones:**

- Las pantallas que no se rediseñan en esta etapa (Mis juegos, la ficha, ¿Lo tengo?, Agregar, Importar, Suscripciones, Ajustes y Tiendas) conservan su armado. Solo toman los colores, los radios, el foco y las letras nuevos.
- Costo cero y ninguna dependencia nueva: Bricolage Grotesque llega por `next/font/google`, que ya es parte de Next.
- El 20 de diciembre de 2026, el usuario decidió cuatro cosas antes de este diseño:
  - la lupa no aparece en «¿Lo tengo?», y la spec se ajustó;
  - dio su sí para los tests de §15;
  - aprobó la carpeta nueva `src/components/art/`;
  - toda la app pasa a cambiar en un solo corte, a 1024 px.
- Desde esta sesión no se llega a vercel.com: los pasos de Vercel de `docs/configuracion-externa.md` no se pudieron contrastar con su documentación, y la guía lo dice.

## Goals / Non-Goals

**Goals:**

- Que el marco de `design/tukiteca/` (barras, entrada, error y pantalla que no existe) se vea como el diseño en 390 y en 1440 px, y que las ventanas medianas y las tablets se resuelvan con la guía.
- Que la paleta, los radios, el foco y las letras del sistema lleguen a toda la app sin reescribir el CSS de las pantallas que se rediseñan en 10b, 10c y 10d.
- Que nada del código dependa de la dirección de Vercel, para que el cambio de dirección sea solo configuración.

**Non-Goals:**

- Renombrar el proyecto, el repo, las rutas (`/library` sigue siendo la dirección de Mis juegos) ni los identificadores internos.
- El tema claro: su bloque de `sistema/tokens.css` entra en 10d.
- Pasar las pantallas no rediseñadas a los nombres nuevos de los tokens, a los espacios de 4 px o a los componentes del sistema.
- Que la lupa del celu abra la pantalla de buscar: eso es 10c.

## Decisions

### §1. Pantallas del diseño que se implementan y en qué difieren

| Pantalla de `design/tukiteca/pantallas/` | Qué se implementa | En qué difiere del diseño |
|---|---|---|
| `PC-MisJuegos.html` | Solo la barra de arriba. La grilla es 10b. | En «¿Lo tengo?» no se muestra el buscador (spec). El engranaje marcado no está dibujado: se marca con `--nav-current`, como una sección de la misma barra. El logo es un componente con el dibujo del cofre (§10), no un `<img>`. |
| Sin dibujo: ventanas de 1024 a 1279 px | La barra de arriba en un renglón, con la guía y la spec. | La lupa es la del celu (redonda, 44 px, `--text-soft`). El «+» es el botón lima de «Agregar juego» sin el texto: 44 × 44 y radio de 8. |
| `Celu-MisJuegos.html` | Las barras de arriba y de abajo. | La lupa está dibujada como `button`: acá es un link a «¿Lo tengo?» con el cursor en el buscador (§5), y no aparece en «¿Lo tengo?». La barra de arriba queda fija con fondo `--bg`, que el dibujo estático no necesita. Los 12 px de abajo de la barra de abajo son el lugar del indicador de inicio: `max(12px, env(safe-area-inset-bottom))`. El engranaje marcado, no dibujado, lleva `--accent-bg` con el ícono en `--accent-text`, como la sección actual de la barra de abajo. |
| `Celu-SinConexion.html` | La franja sin conexión. | Queda fija arriba, junto con la barra. Su fondo (`--warning-bg`) es transparente: se pinta sobre `--bg` para que no se vea lo que pasa por debajo. En la PC, sin dibujo, es la misma franja a todo el ancho. Los textos siguen siendo los de `08`. |
| `PC-Entrada.html`, `Celu-Entrada.html` | La pantalla de ingreso. | Mientras espera, el botón dice «Ingresando…» y se deshabilita, como hoy (no está dibujado). |
| `PC-Error.html`, `Celu-Error.html` | El error de carga, entre las barras. | Ninguna: va sin dibujo, como el diseño, aunque la guía admite uno en los errores. |
| `PC-NoExiste.html`, `Celu-NoExiste.html` | La pantalla que no existe. | Sin el código secreto (fuera de alcance). |
| Sin dibujo: Tiendas en Ajustes | La opción «Tiendas» en el lugar de «Importar». | Con el estilo actual del menú de Ajustes, que se rediseña en 10d. |

Las demás pantallas se siguen comparando con su `design/*.dc.html`, salvo en colores, radios, foco y letras.

### §2. Los colores: de `src/styles/tokens.css` a los de `sistema/tokens.css` sin romper las pantallas viejas

`src/styles/tokens.css` queda en dos bloques:

1. **El sistema.** Los valores de Selva de noche de `design/tukiteca/sistema/tokens.css`, con sus nombres: `--bg`, `--surface`, `--surface-raised`, `--border`, `--border-strong`, `--text`, `--text-soft`, `--text-muted`, `--accent`, `--accent-hover`, `--on-accent`, `--accent-text`, `--accent-bg`, los `--status-*`, `--warning`, `--danger` (con sus `-bg`), `--overlay`, `--track`, `--selected`, `--nav-current`, `--focus`, `--check`, `--skeleton`, `--field-border`, los `--cover-*`, los `--tuki-*` y las sombras. Van en `:root`, sin `[data-theme]`: el bloque de Selva de día entra en 10d.
2. **El puente.** Los nombres viejos (`--color-*`) siguen existiendo, así las pantallas que no se rediseñan no cambian ni una línea. Cada uno toma el valor del sistema que cumple su papel. Este bloque se borra en 10d («se borran los colores viejos»), cuando ya no lo use ninguna pantalla.

| Nombres viejos | Pasan a | Qué cambia a la vista |
|---|---|---|
| `bg`, `surface`, `surface-raised`, `border`, `border-strong` | `var(--bg)`, `var(--surface)`, `var(--surface-raised)`, `var(--border)`, `var(--border-strong)` | De gris azulado a verde casi negro |
| `border-subtle`, `border-row`, `notice-border` | `var(--border)` | El sistema tiene un solo borde suave |
| `border-chip`, `border-chip-lost` | `var(--border-strong)` | — |
| `text`, `text-strong`, `text-body` | `var(--text)` | — |
| `text-soft`, `notice-text`, `family-warning-text` | `var(--text-soft)` | — |
| `text-muted`, `text-faint`, `count` | `var(--text-muted)` | Lo más tenue gana contraste |
| `accent`, `on-accent`, `count-on-accent` | `var(--accent)`, `var(--on-accent)` | El lima es el mismo; el texto encima pasa a `#1b2a05` |
| `accent-soft`, `accent-chosen` | `var(--accent-bg)` | — |
| `accent-border`, `accent-border-soft`, `cover-border`, `cover-border-wish`, `cover-stripe`, `danger-soft` | Quedan como están | Son el lima, el blanco o el rojo con transparencia, y esos colores no cambian |
| `warning`, `warning-bg`, `warning-pill-bg`, `notice-bg`, `notice-icon-bg` | `var(--warning)`, `var(--warning-bg)` | El ámbar `#ffc66b` pasa al naranja `#ffb54d` |
| `family-border` | `color-mix(in srgb, var(--warning) 40%, transparent)` | El mismo borde, con el naranja nuevo |
| `danger`, `danger-bg` | `var(--danger)`, `var(--danger-bg)` | Nada: el rojo es el mismo |
| `sheet`, `sheet-bar` | `var(--surface)` | — |
| `overlay`, `shadow-toast` | `var(--overlay)`, `var(--shadow-float)` | — |
| `cover-N-bg`, `cover-N-fg` | `var(--cover-N-bg)`, `var(--cover-N-fg)` | Nada: mismos valores |
| `bar` | Se borra | Solo la usaba la barra de abajo vieja |
| Paleta de estados: `status-lime`, `-green`, `-amber`, `-gray`, `-blue`, `-coral`, `-violet` y los grupos (`status-in-progress`, `-not-started`, `-finished`, `-dropped`), con sus `-bg` | El valor de su par del sistema, escrito, con un comentario que lo nombra: `#c8f25a`, `#9ec488`, `#ffb54d`, `#b4beb6`, `#8ec5ff`, `#ff9c8a`, `#c9a7ff` | El ámbar pasa al naranja y el gris, al gris verdoso. Los demás no cambian |

- **Los estados no necesitan migración.** La base guarda la clave (`lime`, `amber`…) y `StatusBadge` arma `var(--color-status-<clave>)`: cambia el valor, no la clave. `GROUP_COLORS` ya da gris a los estados propios de Sin empezar y rojo a los de Dejado.
- **Por qué la paleta de estados va con el valor escrito y no con `var()`:** `StatusBadge.test` lee `tokens.css` y resuelve un solo nivel. Con el valor escrito, en ese test solo cambian los tres colores que de verdad cambian (§15). En 10b, `StatusBadge` pasa a los `--status-*` y estas líneas se van.

**Radios.** Entran los del sistema: `--radius-sm` (8), `--radius-md` (12), `--radius-lg` (20) y `--radius-pill`. Dos nombres viejos chocan con otro valor: `--radius-md` era 10 y `--radius-lg` era 12. Por eso se renombran en los módulos, en este orden, con un reemplazo mecánico:

1. `var(--radius-md)` pasa a `var(--radius-sm)`. Son 31 archivos: botones, campos y links de menú, que van a 8.
2. `var(--radius-lg)` pasa a `var(--radius-md)`. Son 23 archivos, y el valor sigue en 12.

Los demás radios viejos quedan como puente hasta 10d, con el valor del sistema más cercano. En un empate decide su uso principal.

| Viejo | Valor | Pasa a |
|---|---|---|
| `xs`, `check-cover-mobile` | 6, 9 | `var(--radius-sm)` |
| `notice`, `field-search` | 14 | `var(--radius-md)` |
| `xl` | 16 (empate: son paneles) | `var(--radius-md)` |
| `2xl`, `dialog`, `sheet` | 18, 20, 24 | `var(--radius-lg)` |

**Espacios, tamaños y medidas.** Los nombres del sistema `--space-1…16` (pasos de 4 px) chocarían con los de `src`, `--space-<px>`, que usan todas las pantallas. Por eso no entran: `src` conserva los nombres en px, que ya cubren los ocho pasos del sistema (`space-1` es `--space-4`, `space-2` es `--space-8`…, `space-16` es `--space-64`). El código nuevo usa solo esos ocho. Los tamaños de letra siguen como `--text-<px>`.

Además entran `--field-height` (de 46 a 44, el del sistema) y `--field-height-bar` (40, nuevo). `--touch-target` ya vale 44.

**El foco** pasa de `--color-accent` a `--focus` en `globals.css` y en los tres módulos con su propio contorno (`Checkbox`, `GameCard`, `SubscriptionLists`). De noche es el mismo lima.

**Siempre oscura.** `:root` lleva `color-scheme: dark`, y `viewport` suma `colorScheme: "dark"`. Así los controles nativos también se ven oscuros con el sistema en modo claro, como pide «Siempre oscura hasta el tema claro».

### §3. Letras

- **Títulos:** `Bricolage_Grotesque` de `next/font/google`, variable, con el eje `opsz` (`axes: ["opsz"]`) y el subconjunto `latin`. Es lo que carga el diseño (`opsz` de 12 a 96, peso 700): el tamaño óptico ajusta el trazo a 22, 32 y 40 px. Reemplaza a `Space_Grotesk`.
- **El resto:** Inter (400, 500 y 600) y JetBrains Mono (500) siguen igual.
- **Nombres:** las variables de `next/font` pasan a `--font-display-face`, `--font-sans-face` y `--font-mono-face`. Los tokens del sistema `--font-display`, `--font-sans` y `--font-mono` las usan, y los viejos `--font-heading` y `--font-body` quedan como puente.
- Las letras se bajan al compilar y se sirven desde la app: el navegador no le pide nada a Google.

`PageHeader`, el título de todas las pantallas, pasa al estilo `page-title` del sistema: Bricolage 700, 40/44 en PC y 32/36 en el celu.

### §4. Un solo corte, en 1024 px

En los 49 archivos con cortes, `min-width: 768px` pasa a `min-width: 1024px`, y `max-width: 767px` a `max-width: 1023px`. También el interlineado de `globals.css`. Así toda la app cambia en un solo lugar, el mismo de las barras:

- una tablet de 900 px ve todo como el celu (escenario «Tablet»);
- las zonas de 44 px valen en todo lo que tiene la barra de abajo;
- el aviso flotante (`Toast`) queda arriba de la barra de abajo mientras esa barra exista.

En 390 y en 1440 px no cambia nada. Los cortes que ya estaban en 1024 quedan. `tokens.css` lo dice en un comentario (un `@media` no acepta variables), y `docs/decisiones.md` §5 suma la fila.

### §5. La barra de arriba: un solo componente para los tres anchos

`TopNav` pasa a ser la barra de arriba en todos los anchos, con un solo DOM que el CSS acomoda. Así no hay dos «Ajustes» o dos «Agregar juego» a la vez, y no se duplica código.

| Ancho | Qué muestra |
|---|---|
| Menos de 1024 | Alto 60. El logo (32 px y el nombre en 20), la lupa, el «+» lima redondo y el engranaje sin borde. Sin secciones: van en la barra de abajo. |
| 1024 a 1279 | Alto 72. El logo (36 y 22), las secciones, la lupa, el «+» y el engranaje con borde. |
| 1280 o más | El buscador de 300 px en lugar de la lupa, y «Agregar juego» con su texto. |

- **El logo** es un link a `/library` con el nombre accesible «Tukiteca, ir a Mis juegos» (`nav.logo`).
- **Las secciones** miden 40 de alto (la spec pide 36 o más en la PC), con letra de 15 en 600. La actual lleva `--nav-current` y `aria-current="page"`.
- **«Agregar juego»** es un solo link. Debajo de 1280, su texto queda oculto a la vista pero no al lector, que sigue leyendo «Agregar juego».
- **La lupa** es un link a `/check?focus=search` con el nombre «Buscar un juego». La página de «¿Lo tengo?» valida `focus` con Zod (`z.literal("search")`, y cualquier otro valor se ignora). Le pasa a `CheckScreen` una prop que, al montar, pone el foco en su buscador con el `ref` que ya existe. Va un parámetro en lugar de enfocar siempre para que la lupa y la sección «¿Lo tengo?» de la barra de abajo no hagan lo mismo.
- **En «¿Lo tengo?»** no se muestran ni el buscador ni la lupa (decisión del usuario y spec): la pantalla ya es un buscador.
- **El engranaje** (`GearIcon`, el trazo del diseño) es un link a `/settings` con el nombre «Ajustes». Mientras `isSettingsPath` es verdadero, lleva `aria-current="page"` y la marca de §1.
- **Fija arriba.** `ShellFrame` envuelve la franja sin conexión y la barra en un bloque `position: sticky; top: 0`, con el margen seguro de arriba y fondo `--bg`. Va por debajo de las ventanas y de las hojas, que tienen `z-index` 20. Es `sticky` y no `fixed` para que el contenido no necesite un relleno que adivine el alto de la barra. Ningún contenedor de la app puede tener `overflow: hidden`, porque eso rompe el `sticky` (riesgos).

### §6. La barra de abajo

Se ve debajo de 1024 px: fija, de 76 px, con fondo `--surface` y borde de arriba `--border`. Lleva cuatro links, Mis juegos, ¿Lo tengo?, Importar y Suscripciones, con los íconos del diseño: grilla, lupa con tilde, bajar y flechas en ronda. Cada ícono va en una píldora de 56 × 30, con el nombre en 11/14.

- **La sección actual:** la píldora en `--accent-bg`, el ícono en `--accent-text` y el nombre en `--text` con 600.
- **Las demás:** el ícono en `--text-soft` y el nombre en `--text-muted`.

Cada link ocupa un cuarto del ancho y 64 px de alto. El contenido (`main`) deja abajo 76 px, más el margen seguro y un respiro, para que la barra no tape nada.

### §7. Secciones, Ajustes y Tiendas

- **`sections.ts`:** `SECTIONS` pasa a `library`, `check`, `import` y `subscriptions`, en el orden de la spec. `sectionForPath` marca `import` en `/import` y en sus guías, y `library` en la ficha, como hoy. `isSettingsPath` pasa a ser `/settings/**` y `/stores/**`.
- **Ajustes marcado:** en Ajustes y en Tiendas se marca el engranaje y ninguna sección.
- **`SettingsNav`:** ofrece «Estados y motivos», «Avisos», «Cuenta» y «Tiendas» (`/stores`), en el lugar de Importar.
- **Las pantallas:** Tiendas sigue en `/stores`, con su título propio. Importar deja de pasar `settingsActive`, porque ahora la marca su sección.

### §8. «Mis juegos»

- **Cambian estos textos:** el nombre de la sección, el título de la pantalla, los links de volver («Volver a Mis juegos» en la ficha y en la pantalla que no existe) y el título de la entrada («Ingresá a Tukiteca»). La ruta sigue siendo `/library`, así los links guardados siguen andando. «Tu biblioteca» queda en los demás textos, como pide la spec.
- **`PageHeader` pierde `wideTitle`:** solo lo usaba Mis juegos, para «Biblioteca» y «Tu biblioteca», y ahora el título es uno solo.
- **El link de volver de la ficha** conserva sus dos textos hasta 10c: a la vista dice «Mis juegos» (en el celu, solo la flecha), y su nombre accesible es «Volver a Mis juegos», que es lo que verifica el escenario.

### §9. Sin el círculo con la inicial

- **Se borran:** `SettingsAvatar`, `AddGameShortcut` (el «+» ahora está en la barra), `ComingSoon` con su texto «Próximamente» (el requisito se va) y `model/account/avatar.ts`.
- **`avatarInitial` sale de todos lados:** de `TopNav`, `PageHeader`, `AppShell` y `ShellFrame`, de las pantallas (Mis juegos, ¿Lo tengo?, Importar, Tiendas y Suscripciones), del layout de Ajustes, de la app sin conexión, de `OfflineSnapshot` y de `/api/offline/snapshot`.
- **`SNAPSHOT_VERSION` sigue en 1.** Una copia guardada con el campo de más se sigue leyendo bien, y subir la versión borraría la copia sin conexión de todos los dispositivos sin necesidad.
- **`PageHeader` queda con el título y las acciones.**

### §10. Nombre e ícono

- **`src/shared/app-name.ts`** exporta `APP_NAME = "Tukiteca"`.
  - Es un nombre propio que no se traduce (guía), así que es una constante y no un texto de catálogo.
  - Lo usan la metadata, el manifest, el título de iPhone, `Logo` y el título de respaldo de las notificaciones.
  - Va en `shared/` porque lo usan `app/`, `components/` y el service worker, y el service worker no puede importar `app-icon.tsx`, que arrastra `next/og`.
- **`src/components/art/`** (carpeta nueva, aprobada) tiene los dibujos del diseño: `TukitecaIcon` (el cofre), `Key` (la llave), `Slime` y `Ghost`.
  - Cada uno es el SVG de `design/tukiteca/assets/`, copiado tal cual en JSX, con una prop `size` y `aria-hidden`.
  - Sus colores son parte del dibujo (la guía: «No se le cambian los colores») y no tokens. Además, `ImageResponse` no puede leer variables de CSS.
  - Se copian porque `src/` no importa nada de `design/`.
  - En 10b se suman acá Tuki y los demás dibujos.
- **Logo:** `TukitecaIcon` más `APP_NAME`. `LogoIcon` se borra.
- **Íconos de la app instalada:** `app-icon.tsx` dibuja `TukitecaIcon`.
  - Los «any» (192 y 512) son el cuadrado lima redondeado del diseño, con las esquinas transparentes.
  - El «maskable» (512) y el de iPhone (180) llevan fondo lima entero (`#c8f25a`, el `--accent`), con el dibujo dentro del círculo seguro del 80 %. Android recorta su propia forma, e iPhone pinta de negro lo transparente.
  - `THEME_BACKGROUND` pasa a `#0f1512` (`--bg`). La pestaña del navegador usa `/icon/192`, que Next enlaza solo.
- **Textos:** los del catálogo que nombran a la app pasan a «Tukiteca» (§16). `sw-push.ts` usa `APP_NAME` como título de respaldo. La etiqueta interna `ludoteca` de las notificaciones queda.
- **Lo interno sigue diciendo Ludoteca, porque el código se llama así:**
  - el `Symbol` de `AppError`;
  - la base de IndexedDB `ludoteca-offline` y la clave de las búsquedas recientes;
  - el origen de `next-path.ts`;
  - los nombres de las consultas del marcador de IGN;
  - la variable global de la base;
  - los mensajes internos de los errores, que no se muestran.

  Cambiar los nombres del dispositivo perdería la copia y las búsquedas sin ningún cambio a la vista.
- **`EMAIL_NOT_ALLOWED_MESSAGE` queda en «Esta cuenta no tiene acceso a Ludoteca».**
  - Es la marca que devuelve el hook de Supabase (migración `0001`) y que reconoce el ingreso; la pantalla nunca la muestra, sino `errors.EMAIL_NOT_ALLOWED`.
  - Cambiarla obligaría a una migración, y habría un rato en que el hook y el código no coincidirían.
  - El callback la traduce a `/login?error=not_allowed`, así que no llega a la dirección de la app.

### §11. Las pantallas del marco

- **Entrada (`/login`).** La página pone arriba el logo (sin link, como el diseño). `LoginCard` se rearma como el centro del diseño, con las mismas props, así sus tests siguen pasando:
  - la llave, de 120 px en PC y 104 en el celu;
  - el título;
  - el texto;
  - si hay, el aviso de error con el triángulo en `--danger` sobre `--danger-bg`, arriba del botón;
  - el botón lima de 48 de alto y hasta 400 de ancho.
- **Error de carga.** `LoadError` lleva:
  - el título «Game over… por ahora» (`nav.loadErrorTitle`, un `h1`);
  - el texto de siempre;
  - «Reintentar» como botón secundario, con el ícono de volver a cargar.

  Va centrado en el alto que dejan las barras. Sigue en una región `role="alert"`, y `error.tsx` no cambia.
- **Pantalla que no existe (`app/not-found.tsx`).** Va fuera del grupo `(app)`, así que sin barras. Arriba lleva el logo con link a Mis juegos. Abajo:
  - el slime y el fantasma, decorativos;
  - el título;
  - el texto;
  - «Volver a Mis juegos» como botón lima, a todo el ancho en el celu.

  La de un juego que no existe (`/games/<id>`) sigue igual hasta 10c.

### §12. Reglas para todas las pantallas (`globals.css`)

- **Barras de desplazamiento:** `scrollbar-width: none` en todos los elementos, y `::-webkit-scrollbar { display: none }` para Safari. Lo que se desliza se sigue deslizando con la rueda, el dedo y el teclado.
- **Sin palabra suelta:** `text-wrap: balance` en `h1`, `h2` y `h3`, y `text-wrap: pretty` en `p` y `li`. Un navegador sin `pretty` corta como siempre.
- **Campos de 16 px en el celu:** debajo de 1024 px, `input`, `select` y `textarea` llevan `font-size: var(--text-16) !important`.
  - Las clases de los módulos ponen 13 a 15 px y le ganan en especificidad a un selector de elemento.
  - Es la única forma de que la regla valga en las pantallas viejas sin tocar cada una, y es el único `!important` de la app.
- **Zonas táctiles:** con el corte en 1024 (§4), las reglas de 44 px de las pantallas valen en todo el ancho del celu y de la tablet. Las barras nuevas miden 44 o más en el celu, y 40 o más en la PC.

### §13. La franja sin conexión

`OfflineBanner` toma el diseño de `Celu-SinConexion.html`:

- el triángulo en `--warning`;
- el texto en `--text`, en 13/18;
- el fondo `--warning-bg` sobre `--bg`;
- el borde de abajo.

Sigue en `role="status"` y con los mismos textos, ahora dentro del bloque fijo de §5.

### §14. Qué nombra la dirección vieja de Vercel

- **El código, las variables y la configuración del repo: nada.**
  - El origen sale de cada pedido: `signInWithGoogleAction` arma el `redirectTo` con el encabezado `origin`, y las direcciones de las notificaciones salen del service worker.
  - Los crons de `vercel.json` son rutas relativas.
  - `.env.example`, `config/env.ts`, `next.config.ts` y `vercel.json` no tienen ninguna dirección.

  No hay nada que cambiar en el código.
- **El repo, como dato de ejemplo:**
  - `tests/app/sw-push.test.ts` (`ORIGIN = "https://ludoteca.vercel.app"`) y `tests/adapter/ign/ign-bookmarklet.test.ts` (`hostname: "ludoteca.vercel.app"`) usan una dirección de ejemplo que no depende de la real, así que no se tocan.
  - La etapa `01` de `docs/configuracion-externa.md` habla de `<tu-proyecto>.vercel.app` en general, y la sección nueva de 10a dice qué cambiar.
- **Fuera del repo, que configura el usuario:**
  - los dominios de Vercel (el nuevo y la redirección del viejo);
  - la Site URL y las Redirect URLs de Supabase;
  - los «Authorized JavaScript origins» de Google, y conviene cambiar también el nombre en Branding;
  - el «Domain name» de la clave de Steam es solo informativo y no hace falta cambiarlo.
- **En cada dispositivo:** la app instalada, la sesión, el service worker con su suscripción a los avisos, la copia sin conexión y las búsquedas recientes quedan atados al origen viejo. El antes y el después están en la guía.

### §15. Tests

**Los existentes que cambian, archivo por archivo.** Cada test que se toca pasa a leer sus textos del catálogo con `translator("es")` (o `renderWithIntl` en los de componentes), como pide `docs/ux-pendientes.md`.

*e2e, con el sí del 18 de diciembre (Impact de `proposal.md`):*

- `navigation.spec.ts`:
  - «Encabezado en la PC»: las cuatro secciones nuevas y sus títulos, sin Tiendas.
  - «Navegación en el celu»: toca «Importar», y «Mis juegos» queda sin marcar.
  - «el avatar muestra la inicial del usuario»: lo reemplaza «Sin Tiendas ni círculo con la inicial».
- `score-labels.spec.ts`, «Prender las etiquetas y Puntaje con etiqueta»: el link «Biblioteca» pasa a «Mis juegos».
- `access.spec.ts`, «Mail no permitido» y «muestra el mismo mensaje cuando el rechazo viene del hook de Supabase»: lo que se ve sale del catálogo, y lo que manda el hook falso, de `EMAIL_NOT_ALLOWED_MESSAGE`.
- `notices.spec.ts`, «Permiso negado».
- `pwa.spec.ts`, «Instalar en Android» (el nombre, y el fondo `#0f1512` con el sí del 20) e «Instalar en iPhone».
- `import.spec.ts`, «Biblioteca vacía»: en `/import` queda marcada la sección Importar, no el engranaje.
- `score-slider.spec.ts` y `support/library.ts`: `isNarrow` pasa de `< 768` a `< 1024`.

*e2e, con el sí del 20 de diciembre:* `database.spec.ts`, «Base que no responde al abrir la Biblioteca», suma «Game over… por ahora» y las barras a la vista.

*Unitarios y de componentes, con el sí del 20 de diciembre.* Lo que se borra porque el comportamiento cambia se reemplaza por un test del comportamiento nuevo.

- **Sin avatar:**
  - `tests/model/account/avatar.test.ts` se borra con `model/account/avatar.ts`. Lo reemplazan, en `TopNav.test.tsx`, «el engranaje lleva a Ajustes» y «el engranaje queda marcado en Ajustes y en Tiendas».
  - `tests/components/layout/PageHeader.test.tsx`:
    - se van «muestra el título y un acceso a Ajustes con la inicial del usuario» y «marca el avatar cuando el usuario está en Ajustes», que reemplazan los del engranaje;
    - se va «incluye los dos títulos cuando el diseño usa uno distinto en pantallas anchas», que reemplaza el e2e «Título de la sección»;
    - «muestra las acciones que recibe» pierde `avatarInitial`.
  - `tests/components/layout/ComingSoon.test.tsx` se borra con el componente, sin reemplazo: el requisito se va (REMOVED) y no hay comportamiento nuevo que probar.
  - Solo pierden `avatarInitial="L"`, o el campo de la copia:
    - layout: `TopNav.test.tsx`, `TopNav-check.test.tsx` y `nav-texts.test.tsx`;
    - Mis juegos: `library-screen.test.tsx`, `library-screen-offline.test.tsx`, `store-filter-hidden.test.tsx` y `status-names.test.tsx`;
    - otras pantallas: `subscriptions-screen.test.tsx`, `stores-screen.test.tsx`, `app-shell.test.tsx`, `import-screen.test.tsx`, `check-screen.test.tsx` y `check-screen-offline.test.tsx`;
    - la copia sin conexión: `model/device/snapshot.test.ts`, `app/api/offline/snapshot/route.test.ts` y `device/device-fixtures.ts`.
- **Navegación:**
  - `BottomNav.test.tsx`: las cuatro secciones nuevas, en orden.
  - `TopNav.test.tsx`: «marca solo la sección actual» con Importar en lugar de Tiendas, y «muestra «Agregar juego» y el acceso a Ajustes con la inicial» pasa al engranaje.
  - `TopNav-check.test.tsx`: el buscador se llama «Buscar un juego», y no hay lupa en «¿Lo tengo?».
  - `nav-texts.test.tsx`: las secciones en inglés.
  - `sections.test.ts`: `/stores` deja de ser sección y es Ajustes, e `/import` es sección.
  - `import-sections.test.ts`: `/import` y sus guías marcan Importar y no Ajustes.
  - `use-active-section.test.ts`: `/stores` es Ajustes.
  - `SettingsNav.test.tsx`: «Tiendas» en lugar de «Importar».
- **Tukiteca:**
  - `InstallSection.test.tsx`: «sin evento ni iPhone dice en qué navegadores se instala» pasa a llamarse «Texto que nombra a la app».
  - `notices-screen.test.tsx`: «Permiso negado» y la clave rechazada.
  - `manifest.test.ts`: el nombre del test, el nombre de la app y el fondo.
  - `sw-push.test.ts`: el título de respaldo.
  - `offline-app.test.tsx`: `NO_DATA`.
  - `notice-texts.test.ts`: «Notificación de prueba».
- **Colores:** en `StatusBadge.test.tsx`, «Color de «Quiero jugarlo»» pasa a `#ffb54d`, y ««Backlog» se ve en gris» y «el grupo not_started se ve en gris claro» pasan a `#b4beb6`.

**Tests nuevos.** Cada escenario de las specs tiene un test con su nombre (la lista, en `tasks.md`).

- Los del marco van en `navigation.spec.ts`, los de la entrada en `access.spec.ts`, los de la franja en `pwa.spec.ts` (que ya tiene cómo cortar la conexión) y los de la paleta en los tests de componentes.
- Los de un ancho propio fijan su ventana y llevan la etiqueta del proyecto que les corresponde: 900 px («Tablet») y 1100 px (ventanas medianas) con `@desktop`.
- «Buscar desde la barra» se suma aunque «buscar en el encabezado lleva a ¿Lo tengo? con el texto» siga igual: el existente no se toca.

**Cargar 214 juegos.** Para «Al bajar en la PC», «Al bajar en el celu» y «Mis juegos con muchos juegos» se suma una ruta al servidor de la base de los e2e (`db-server.mts`), como la que habilita cuentas, y un helper `seedLibrary(page, count)` en `tests/e2e/support/`. Carga juegos a mano de una vez para la cuenta del test, con su id de usuario calculado como el servidor falso de Auth. Agregarlos de a uno por la pantalla llevaría minutos. Es código de soporte: no cambia ningún test.

**En inglés:** un e2e nuevo con `@i18n` recorre las barras, la entrada y la pantalla que no existe en inglés, con `expectNoSpanish`.

### §16. Textos de los catálogos

| Clave | es | en |
|---|---|---|
| `nav.sections.library` | Mis juegos | My games |
| `nav.sections.import` (nueva) | Importar | Import |
| `nav.sections.stores` | Se borra | — |
| `nav.logo` (nueva) | Tukiteca, ir a Mis juegos | Tukiteca, go to My games |
| `nav.search` | Buscar un juego | Search for a game |
| `nav.searchPlaceholder` | Buscá un juego… | Search for a game… |
| `nav.comingSoon` | Se borra | — |
| `nav.loadErrorTitle` (nueva) | Game over… por ahora | Game over… for now |
| `nav.notFound.back` | Volver a Mis juegos | Back to My games |
| `library.title` | Mis juegos | My games |
| `library.wideTitle` | Se borra | — |
| `game.back` / `game.backLabel` | Mis juegos / Volver a Mis juegos | My games / Back to My games |
| `login.pageTitle` / `login.title` | Ingresar · Tukiteca / Ingresá a Tukiteca | Sign in · Tukiteca / Sign in to Tukiteca |
| `settings.import` pasa a `settings.stores` | Tiendas | Stores |
| `errors.EMAIL_NOT_ALLOWED` | Esta cuenta no tiene acceso a Tukiteca. | This account doesn’t have access to Tukiteca. |
| `errors.PUSH_ENDPOINT_NOT_ALLOWED`, `settings.install.unsupported`, `offline.noData`, `notices.test.title`, `noticeSettings.device.denied`, `noticeSettings.device.keyRejected` | «Ludoteca» pasa a «Tukiteca» | «Ludoteca» pasa a «Tukiteca» |

## Risks / Trade-offs

- [`tukiteca.vercel.app` puede estar tomada] → El usuario lo ve al sumarla en Vercel. Si pasa, se frena: hay que elegir otra dirección y corregir la propuesta, la spec y la guía. El código no cambia, porque no nombra la dirección.
- [Los pasos de Vercel no se pudieron contrastar con su documentación desde esta sesión] → La guía lo avisa y dice qué buscar si el panel no coincide.
- [Un `overflow: hidden` en un contenedor rompe el `sticky`] → Los e2e «Al bajar en la PC» y «Al bajar en el celu» lo detectan.
- [`ImageResponse` (satori) con un SVG en línea con `transform` y `opacity`] → El ícono actual ya es un SVG en línea. Si algún atributo no se dibuja, el mismo SVG va como `data:image/svg+xml` en un `<img>`. «Instalar en Android» pide cada ícono y verifica que sea PNG, y la comparación con el diseño lo mira.
- [Sin barras de desplazamiento, con el mouse no se ve cuánto falta] → Es una decisión de la guía. La rueda y el teclado siguen andando, y lo que se desliza se nota porque queda cortado en el borde.
- [Entre 768 y 1023 px, las pantallas pasan al armado del celu] → Es lo que pide la spec («Tablet»). En 390 y en 1440, que es lo que se dibuja y se prueba, no cambia nada.
- [El puente duplica valores: la paleta de estados está escrita dos veces] → Dura hasta 10b (`StatusBadge`) y 10d (el puente entero), y cada línea nombra su par del sistema.
- [Renombrar los radios en 54 archivos] → Es un reemplazo mecánico en dos pasadas, en orden. Las ventanitas que usaban el viejo `--radius-md` quedan en 8 en lugar de 12 hasta su rediseño.
- [El `!important` de los campos le gana a cualquier campo del celu] → Es lo que pide la spec. Es una sola regla, comentada.
- [En iPhone, el foco al llegar por la lupa no abre el teclado: Safari solo lo abre con un toque] → El cursor queda en el campo y un toque abre el teclado. En 10c la lupa abre su propia pantalla.
- [El cambio de dirección obliga a reinstalar la app, volver a ingresar y prender los avisos en cada dispositivo, y si no se apagan antes, los avisos llegan dos veces] → La guía pone el antes y el después, y el PR lo avisa.

## Migration Plan

1. **Sin migración de base:** los colores cambian de valor, no de clave.
2. **El PR:** el CI corre como siempre. La vista previa se prueba en su dirección de siempre (`…-<usuario>.vercel.app`), que Supabase ya permite con el comodín de Redirect URLs, así que probar el PR no necesita la configuración nueva.
3. **La dirección nueva:** el usuario sigue la sección «Etapa 10a-marco» de `docs/configuracion-externa.md`. Con el código no importa el orden respecto de la fusión, porque no depende de la dirección. La guía sugiere hacerlo cerca de la fusión, para que el nombre y la dirección nuevos lleguen juntos. El agente no la da por hecha: la pide al final de las tareas y la avisa en el PR.
4. **Si hay que volver atrás:** se revierte el PR. La redirección se saca en Vercel, y Supabase y Google pueden aceptar las dos direcciones mientras tanto.

## Open Questions

- Si los nombres de espacios del sistema (`--space-1…16`) entran a `src` renombrando los de px, o si `src` se queda con los de px. No cambia esta etapa: se decide al empezar 10b, cuando las pantallas pasen a los espacios de 4 px.
