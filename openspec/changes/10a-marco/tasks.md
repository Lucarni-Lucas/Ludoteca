# Tasks

Los nombres entre comillas son escenarios de las specs del cambio, y cada uno lleva al menos un test con ese mismo nombre. Los que no figuran abajo ya tienen su test y no cambian:

- de `acceso`: «Ingreso de un usuario permitido» y «Vuelve a la pantalla pedida»;
- de `navegacion`: «Reintentar», «Cambio que no se guarda» y «Las demás pantallas siguen andando»;
- los de `estados-propios`, `lo-tengo`, `suscripciones` y `avisos`, salvo «Notificación de prueba»;
- de `pwa`: «Instalar en la PC», «Instalar desde Ajustes», «Pasos en iPhone» y «Ya instalada».

Las tareas que tocan su pantalla los corren. Los «§» remiten a `design.md`.

Cada texto nuevo o cambiado de la interfaz entra en `es.json` y en `en.json` dentro de la misma tarea, y el test de los catálogos lo verifica.

**Tests existentes:** solo se cambian los de `design.md` §15, cada uno en la tarea que lo nombra.

- **Sí del usuario:** el 18 de diciembre de 2026 para los e2e del Impact de `proposal.md`, y el 19 de diciembre para los demás de §15.
- **Al tocarlos:** cada uno pasa a leer sus textos del catálogo con `translator("es")`, o con `renderWithIntl` en los de componentes.
- **Al borrar uno:** se reemplaza por un test del comportamiento nuevo.
- **Cualquier otro:** si una tarea necesita cambiar un test que no está en §15, se frena y se pregunta.

**Sin migraciones.** La dirección nueva la configura el usuario (§14 y `docs/configuracion-externa.md`): ninguna tarea la da por hecha.

**Verificación:** cada tarea corre los tests afectados (`npx vitest related <archivos> --run`) y los e2e de las pantallas que toca, a 390 y 1440 px (`npx playwright test tests/e2e/<pantalla>.spec.ts --project=mobile-es --project=desktop-es`). Las que tocan `styles/tokens.css` corren toda la suite de Vitest, como pide CLAUDE.md.

## 1. Paleta, radios, foco, letras y reglas de pantalla

- [x] 1.1 Llevar a `styles/tokens.css` el bloque del sistema (Selva de noche, sin `[data-theme]`) y armar el puente de los nombres viejos (§2): `var()` a su par del sistema, la paleta de estados con su valor escrito y comentado, y el comentario del corte en 1024 px.
  - Poner `color-scheme: dark` en `:root` y `colorScheme: "dark"` en el `viewport` de `app/layout.tsx`.
  - El foco pasa a `var(--focus)` en `globals.css` y en `Checkbox`, `GameCard` y `SubscriptionLists`.
  - Tests:
    - en `StatusBadge.test.tsx`, los tres colores de §15: «Color de «Quiero jugarlo»» queda en `#ffb54d`, y el de «Backlog» y el del grupo, en `#b4beb6`;
    - nuevo, en el mismo archivo, «Estado propio de Sin empezar»: el color de un estado propio de Sin empezar (`statusColorFor("not_started", null)`) se ve `#b4beb6`;
    - «Color de un estado terminado» y «Color de «Lo probé»» pasan sin cambios;
    - e2e nuevo en `navigation.spec.ts`, «Sistema en modo claro»: con `emulateMedia({ colorScheme: "light" })`, el fondo de Mis juegos es `rgb(15, 21, 18)`.
  - Verificar: toda la suite de Vitest y `npx playwright test tests/e2e/navigation.spec.ts`.
- [x] 1.2 Pasar los radios al sistema (§2), con un reemplazo mecánico en este orden:
  1. en los módulos, `var(--radius-md)` pasa a `var(--radius-sm)`;
  2. después, `var(--radius-lg)` pasa a `var(--radius-md)`;
  3. en `tokens.css`, `--radius-sm`/`md`/`lg`/`pill` toman los valores del sistema, y los otros radios viejos quedan como puente con el valor más cercano.

  Verificar:
  - `grep -rn "radius-" src --include=*.css` solo da nombres que existen en `tokens.css`;
  - `npm run lint` y `npm run build`;
  - `npx playwright test tests/e2e/accessibility.spec.ts`;
  - mirar Mis juegos, la ficha y una ventana en 390 y en 1440 px.
- [x] 1.3 Cambiar Space Grotesk por `Bricolage_Grotesque` (variable, con `axes: ["opsz"]`, subconjunto `latin`) en `app/layout.tsx`, con las variables `--font-display-face`, `--font-sans-face` y `--font-mono-face`. En `tokens.css`, sumar `--font-display`, `--font-sans` y `--font-mono`, y dejar `--font-heading` y `--font-body` como puente (§3). `PageHeader` pasa al estilo `page-title`: 40/44 desde 1024 px y 32/36 debajo.
  - Test e2e nuevo en `navigation.spec.ts`, «Título de una pantalla»: el título «Suscripciones» tiene una `font-family` que empieza por «Bricolage Grotesque».
  - Verificar: `npm run build` y `npx playwright test tests/e2e/navigation.spec.ts`.
- [x] 1.4 Pasar todos los cortes de 768 a 1024 px (§4): `min-width: 768px` pasa a `1024px`, y `max-width: 767px` a `1023px`, en los 49 archivos y en `globals.css`. El `Toast` queda arriba de la barra de abajo hasta 1024.
  - En `tests/e2e/score-slider.spec.ts` y `tests/e2e/support/library.ts`, `isNarrow` pasa a `< 1024` (§15).
  - Sumar a `docs/decisiones.md` §5 la fila «Corte entre celu y PC: 1024 px desde `10a` (antes 768)».
  - Verificar:
    - `grep -rnE "768px|767px" src` no da nada;
    - `npx playwright test tests/e2e/add.spec.ts tests/e2e/score-slider.spec.ts tests/e2e/library.spec.ts tests/e2e/accessibility.spec.ts`.
- [x] 1.5 Sumar las reglas de pantalla a `globals.css` (§12): barras de desplazamiento ocultas, `text-wrap: balance` en los títulos, `text-wrap: pretty` en los párrafos, y campos de 16 px debajo de 1024 con el `!important` comentado.
  - Sumar a `tests/e2e/support/db-server.mts` la ruta que carga N juegos a mano para una cuenta, y a `tests/e2e/support/` el helper `seedLibrary(page, count)` (§15).
  - Tests e2e nuevos en `navigation.spec.ts`:
    - «Mis juegos con muchos juegos» (`@desktop`): con 214 juegos, `scrollbar-width` es `none`, `clientWidth` es igual a `innerWidth`, y la rueda del mouse baja la página;
    - «Buscador del celu» (`@mobile`): el campo de «¿Lo tengo?» tiene `font-size` de 16 px.
  - Verificar: `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/check.spec.ts`.

## 2. Nombre e ícono

- [x] 2.1 Crear `shared/app-name.ts` con `APP_NAME = "Tukiteca"` y la carpeta `components/art/` (aprobada) con `TukitecaIcon`, `Key`, `Slime` y `Ghost` (§10).
  - Cada dibujo es el SVG de `design/tukiteca/assets/` copiado tal cual en JSX, con `size` y `aria-hidden`.
  - `Logo` pasa a `TukitecaIcon` con `APP_NAME`, y se borra `LogoIcon`.
  - Verificar: `npm run typecheck` y `npx vitest related src/components/layout/Logo.tsx --run` (los tests de quien usa el logo, sin cambios).
- [x] 2.2 `app-icon.tsx` dibuja `TukitecaIcon` (§10): los «any» tal cual, y el «maskable» y el de iPhone sobre lima entero, con el dibujo en el círculo seguro. Además:
  - `THEME_BACKGROUND` pasa a `#0f1512`;
  - el manifest, la metadata y el título de iPhone usan `APP_NAME` de `shared/`;
  - `sw-push.ts` usa `APP_NAME` como título de respaldo.

  Tests:
  - en `manifest.test.ts`, el nombre del test, el nombre de la app y el fondo;
  - en `sw-push.test.ts`, el título de respaldo;
  - en `pwa.spec.ts`, «Instalar en Android» (nombre y fondo) e «Instalar en iPhone»;
  - e2e nuevo en `pwa.spec.ts`, «Pestaña del navegador»: el título de Mis juegos es «Tukiteca», y el `link rel="icon"` responde un PNG.

  Verificar:
  - `npm run build` y abrir `/icon/192`, `/icon/maskable` y `/apple-icon`;
  - `npx vitest related src/app/app-icon.tsx src/app/sw-push.ts src/app/manifest.ts --run`;
  - `npx playwright test tests/e2e/pwa.spec.ts`.
- [x] 2.3 Pasar a «Tukiteca» los textos del catálogo que nombran a la app (§16): `errors.EMAIL_NOT_ALLOWED` con punto final, `errors.PUSH_ENDPOINT_NOT_ALLOWED`, `settings.install.unsupported`, `offline.noData`, `notices.test.title`, `noticeSettings.device.denied` y `keyRejected`. `EMAIL_NOT_ALLOWED_MESSAGE` queda como está (§10).
  - Tests:
    - en `InstallSection.test.tsx`, el test pasa a llamarse «Texto que nombra a la app»;
    - `notices-screen.test.tsx`, `offline-app.test.tsx` y `notice-texts.test.ts`;
    - en `access.spec.ts`, «Mail no permitido» y el del hook: lo visible sale del catálogo, y el hook falso manda `EMAIL_NOT_ALLOWED_MESSAGE`;
    - en `notices.spec.ts`, «Permiso negado».
  - Verificar:
    - `npx vitest run tests/i18n`;
    - `npx vitest related` de los componentes tocados;
    - `npx playwright test tests/e2e/access.spec.ts tests/e2e/notices.spec.ts`.

## 3. Secciones, Mis juegos, Ajustes y Tiendas

- [x] 3.1 Cambiar las secciones (§7, §8):
  - `SECTIONS` pasa a Mis juegos, ¿Lo tengo?, Importar y Suscripciones;
  - `sectionForPath` marca `import` en `/import` y en sus guías, e `isSettingsPath` pasa a `/settings` y `/stores`;
  - el ícono de Importar se suma a `BottomNav`;
  - en el catálogo: `nav.sections.*` (con `import` nueva y sin `stores`), `library.title`, `game.back`, `game.backLabel` y `nav.notFound.back`;
  - se borran `library.wideTitle` y la prop `wideTitle` de `PageHeader`.

  Tests (§15):
  - unitarios: `sections.test.ts`, `import-sections.test.ts`, `use-active-section.test.ts`, `BottomNav.test.tsx`, `nav-texts.test.tsx` (las secciones), «marca solo la sección actual» de `TopNav.test.tsx`, y el caso de los dos títulos de `PageHeader.test.tsx`, que se va;
  - e2e cambiados: en `navigation.spec.ts`, «Encabezado en la PC» y «Navegación en el celu»; el link de `score-labels.spec.ts`; y en `import.spec.ts`, «Biblioteca vacía», con la sección Importar marcada;
  - e2e nuevos:
    - «Título de la sección»: tocar «Mis juegos» muestra el título «Mis juegos»;
    - «Volver desde una ficha»: el link «Volver a Mis juegos» de la ficha de Hades;
    - en `import.spec.ts`, «Desde la navegación» (`@desktop`): Importar en la barra de arriba abre Importar marcada.

  Verificar: `npx vitest related src/components/layout/sections.ts src/components/layout/BottomNav.tsx src/components/layout/PageHeader.tsx --run` y `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/import.spec.ts tests/e2e/score-labels.spec.ts`.
- [x] 3.2 `SettingsNav` ofrece «Tiendas» (`/stores`) en el lugar de «Importar», con `settings.stores` en el lugar de `settings.import`. Importar deja de pasar `settingsActive`.
  - Tests:
    - en `SettingsNav.test.tsx`, el test de la lista pasa a llamarse «Menú de Ajustes»: «Estados y motivos», «Avisos», «Cuenta» y «Tiendas», sin «Importar»;
    - e2e nuevo en `settings.spec.ts`, «Llegar a Tiendas»: Ajustes, después «Tiendas», muestra Tiendas.
  - Verificar: `npx vitest related src/components/account/SettingsNav.tsx --run` y `npx playwright test tests/e2e/settings.spec.ts tests/e2e/stores.spec.ts`.

## 4. Las barras

Comparar cada paso con `PC-MisJuegos.html` y `Celu-MisJuegos.html` (la barra), con `Celu-SinConexion.html` (la franja) y con §1 para lo que no está dibujado.

- [x] 4.1 La barra de arriba única para los tres anchos, con el engranaje y sin el círculo (§5, §9):
  - `TopNav` lleva el logo con link (`nav.logo`), las secciones desde 1024, el buscador desde 1280 y la lupa debajo (ninguno de los dos en «¿Lo tengo?»), «Agregar juego» (solo el «+» debajo de 1280) y el engranaje (`GearIcon`) marcado en Ajustes y en Tiendas;
  - en el catálogo: `nav.logo`, `nav.search` y `nav.searchPlaceholder`;
  - se borran `SettingsAvatar`, `AddGameShortcut`, `ComingSoon` (con `nav.comingSoon`) y `avatarInitial` de `TopNav`, `PageHeader`, `AppShell`, `ShellFrame`, las pantallas, el layout de Ajustes y la app sin conexión. `PageHeader` queda con el título y las acciones.

  Tests (§15):
  - quitar `avatarInitial` de los tests de pantallas y del marco;
  - en `PageHeader.test.tsx`, se van los casos del avatar;
  - se borra `ComingSoon.test.tsx`;
  - en `TopNav.test.tsx`:
    - cambia «muestra «Agregar juego» y el acceso a Ajustes con la inicial»;
    - nuevos: «el engranaje lleva a Ajustes», «el engranaje queda marcado en Ajustes y en Tiendas» y «Logo» (el cofre y «Tukiteca» en el link «Tukiteca, ir a Mis juegos»);
  - en `TopNav-check.test.tsx`, «Buscar un juego», y nuevo «Sin lupa en ¿Lo tengo?»;
  - en `navigation.spec.ts`:
    - «Sin Tiendas ni círculo con la inicial» reemplaza al del avatar;
    - nuevos: «Sin lupa en ¿Lo tengo?» (`@mobile`), «En Tiendas» (el engranaje marcado y ninguna sección), «Logo» y «Secciones de la PC» (`@desktop`, cada sección mide 36 px o más de alto);
    - «Abrir Ajustes desde el celu» pasa sin cambios.

  Verificar:
  - `npm run typecheck`;
  - `npx vitest related` de los archivos tocados;
  - `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/accessibility.spec.ts tests/e2e/settings.spec.ts`.
- [x] 4.2 Sacar la inicial de los datos (§9): se borran `model/account/avatar.ts` y `avatarInitial` de `OfflineSnapshot` y de `/api/offline/snapshot`, y `SNAPSHOT_VERSION` sigue en 1.
  - Tests (§15): se borra `avatar.test.ts` (lo reemplazan los del engranaje de 4.1), y se quita el campo en `snapshot.test.ts`, `snapshot/route.test.ts` y `device-fixtures.ts`.
  - Verificar: `npm run typecheck`, `npx vitest related src/model/device/snapshot.ts src/app/api/offline/snapshot/route.ts --run` y `npx playwright test tests/e2e/pwa.spec.ts`.
- [x] 4.3 La lupa pone el cursor en el buscador (§5): la página de «¿Lo tengo?» valida `focus=search` con Zod y `CheckScreen` enfoca su buscador al montar.
  - Tests:
    - en `check-screen.test.tsx`, nuevo: con la prop, el buscador tiene el foco, y sin ella no;
    - e2e en `navigation.spec.ts`:
      - «Buscar desde el celu» (`@mobile`): la lupa en Suscripciones lleva a «¿Lo tengo?» con el foco en el buscador;
      - «Ventana de 1100 px» y «La lupa en una ventana mediana» (`@desktop`, ventana de 1100): un solo renglón con la lupa y el «+», y la lupa lleva al buscador enfocado;
      - «Buscar desde la barra» (`@desktop`): «hollow» y Enter muestran «¿Lo tengo?» con «hollow».
  - Verificar: `npx vitest related src/app/(app)/check/check-screen.tsx --run` y `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/check.spec.ts`.
- [ ] 4.4 La barra de abajo del diseño (§6): las píldoras, los íconos nuevos, la actual en `--accent-bg`, y 76 px con el margen seguro. Las barras quedan fijas: el bloque `sticky` de `ShellFrame` con la franja adentro, y el relleno de `main`. La franja toma el diseño (§13).
  - Tests e2e:
    - «Tablet» (`@desktop`, ventana de 900): se ven las dos barras del celu y no las secciones de la PC;
    - «Al bajar en la PC» (`@desktop`) y «Al bajar en el celu» (`@mobile`): con 214 juegos (`seedLibrary`), al final de la página las barras siguen arriba (y abajo) y el título ya no se ve;
    - en `pwa.spec.ts`, «Aviso sin conexión»: el ícono de la franja es `rgb(255, 181, 77)` y la franja queda arriba de la barra;
    - «Botón chico» y «Pantalla angosta» pasan sin cambios.
  - Verificar: `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/pwa.spec.ts tests/e2e/accessibility.spec.ts`, y comparar con el diseño en 390, 900 y 1440 px.
- [ ] 4.5 Las barras en inglés: e2e nuevo con `@i18n` en `navigation.spec.ts` que recorre Mis juegos con la cuenta en inglés y verifica:
  - «My games», «Do I have it?», «Import» y «Subscriptions»;
  - el logo «Tukiteca, go to My games»;
  - `expectNoSpanish` y `expectNoHorizontalScroll`.

  Verificar: `npx playwright test tests/e2e/navigation.spec.ts --project=mobile-en --project=desktop-en`.

## 5. Las pantallas del marco

- [ ] 5.1 La entrada (§11): el logo arriba sin link, y `LoginCard` rearmado con la llave, el título «Ingresá a Tukiteca» (`login.title` y `login.pageTitle`), el texto, el aviso con el triángulo arriba del botón, y el botón.
  - Tests:
    - los de `LoginCard.test.tsx` pasan sin cambios;
    - e2e en `access.spec.ts`: «Entrada en el celu» (`@mobile`: la llave, los textos y el botón, sin barras) y «Cuenta sin acceso» (el aviso queda arriba del botón);
    - un `@i18n` con la entrada en inglés y `expectNoSpanish`.
  - Comparar con `PC-Entrada.html` y `Celu-Entrada.html`.
  - Verificar: `npx vitest related src/components/account/LoginCard.tsx --run` y `npx playwright test tests/e2e/access.spec.ts`, también con `--project=mobile-en --project=desktop-en`.
- [ ] 5.2 El error de carga (§11): `LoadError` con «Game over… por ahora» (`nav.loadErrorTitle`), el texto y «Reintentar» secundario con su ícono, centrado entre las barras.
  - Tests:
    - los de `LoadError.test.tsx` pasan sin cambios, y se suma «muestra «Game over… por ahora» como título»;
    - en `database.spec.ts`, «Base que no responde al abrir la Biblioteca» suma el título y las barras a la vista (§15).
  - Comparar con `PC-Error.html` y `Celu-Error.html`.
  - Verificar: `npx vitest related src/components/layout/LoadError.tsx --run` y `npx playwright test tests/e2e/database.spec.ts`.
- [ ] 5.3 La pantalla que no existe (§11): el logo con link, el slime y el fantasma, el título, el texto y «Volver a Mis juegos».
  - Tests e2e en `navigation.spec.ts`:
    - «Dirección que no existe»: sin barras, con los dibujos y los textos;
    - «Volver a Mis juegos»: lleva a Mis juegos;
    - «Título en dos renglones» (`@mobile`): el título ocupa dos renglones, y «esa» abre el segundo;
    - un `@i18n` con la pantalla en inglés;
    - «una URL inexistente muestra la pantalla en español» (de `access.spec.ts`) pasa sin cambios.
  - Comparar con `PC-NoExiste.html` y `Celu-NoExiste.html`.
  - Verificar: `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/access.spec.ts`, también con `--project=mobile-en --project=desktop-en`.

## 6. Cierre

- [ ] 6.1 Pedirle al usuario la configuración de la dirección nueva (sección «Etapa 10a-marco» de `docs/configuracion-externa.md`), sin darla por hecha y sin probarla desde la nube. Avisarla arriba de todo en la descripción del PR, con el antes y el después en cada dispositivo. Verificar: la descripción del PR lo dice.
- [ ] 6.2 Verificar la definición de terminado de CLAUDE.md:
  - los tests afectados pasan y cada escenario tiene su test con su nombre (revisar la lista de este archivo contra las specs);
  - `npm run lint`, `npm run typecheck` y `npm run build` terminan sin errores;
  - los e2e de las pantallas tocadas pasan a 390 y a 1440 px, y en inglés (`navigation`, `access`, `pwa`, `database`, `settings`, `import`, `accessibility`, `full-english` y `narrow-english`);
  - cada pantalla de §1 se comparó con su diseño en Selva de noche;
  - no hay issues nuevos en SonarQube;
  - las tareas están marcadas, y los textos nuevos están en los dos catálogos.

## Workflow follow-up

- Archivar el cambio (`/opsx:archive`) dentro del PR, con la definición de terminado cumplida. Fusiona el usuario, con el CI en verde.
- Después de fusionar: confirmar con el usuario que la app anda en `tukiteca.vercel.app` y que la dirección vieja redirige.
