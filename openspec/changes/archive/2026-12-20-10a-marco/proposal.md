# Proposal

## Why

La interfaz de las etapas 01 a 09 no se explica sola (`docs/ux-pendientes.md`):

- Importar está escondido.
- A Ajustes solo se llega desde el círculo con la inicial.
- Tiendas aporta poco.
- El nombre «Ludoteca» no tiene identidad propia.

El rediseño va en cuatro partes. Esta primera cambia el marco que comparten todas las pantallas: el nombre, el ícono, la dirección, los colores, las letras y la navegación. Así, las tres siguientes rediseñan cada pantalla sobre una base que ya está hecha.

## What Changes

- **Nombre e ícono.** La app se llama Tukiteca en todos lados:
  - la pestaña del navegador;
  - el logo;
  - la entrada;
  - la app instalada;
  - cada texto que nombra a la app.

  El ícono es el cofre. El proyecto, el repo y el código siguen llamándose Ludoteca.
- **Dirección nueva.** La app pasa a `tukiteca.vercel.app`, y la dirección anterior lleva a la nueva.
- **Estilo nuevo en toda la app, en el tema oscuro (Selva de noche).**
  - Los colores, los radios y el foco salen de `design/tukiteca/sistema/`.
  - En las letras, Bricolage Grotesque reemplaza a Space Grotesk; Inter y JetBrains Mono siguen.
  - Los estados pasan a lima, verde, naranja, gris, celeste, rojo y lila.
- **Navegación.** Cuatro secciones: Mis juegos (antes Biblioteca), ¿Lo tengo?, Importar y Suscripciones.
  - **PC, desde 1024 px:** una barra fija arriba con el logo, las secciones, el buscador, «Agregar juego» y un engranaje para Ajustes, que reemplaza al círculo con la inicial. De 1024 a 1279 px, el buscador y «Agregar juego» quedan como íconos.
  - **Celu y tablet, debajo de 1024 px:** arriba, el logo, la lupa, el «+» y el engranaje; abajo, las cuatro secciones. Las dos barras quedan fijas. En «¿Lo tengo?» no está la lupa, como hoy no está el buscador de la PC: la pantalla ya es un buscador.
  - **Tiendas:** sale de la navegación y pasa al menú de Ajustes, en el lugar de Importar, hasta `10d`.
- **Reglas para todas las pantallas:**
  - no se ven barras de desplazamiento;
  - los títulos se reparten parejo y ningún texto deja una palabra sola en el último renglón;
  - los campos del celu van en 16 px;
  - las zonas táctiles miden 44 px en el celu y 36 px de alto en la PC.
- **Pantallas del marco:**
  - la entrada, con la llave;
  - el error de carga, «Game over… por ahora»;
  - la pantalla que no existe, con el slime y el fantasma.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `navegacion`: las barras de PC y de celu, las ventanas medianas, Mis juegos, Ajustes y Tiendas, el nombre y el ícono, los colores y las letras, las reglas de pantalla, el error de carga y la pantalla que no existe. Se va «Secciones todavía sin construir».
- `estados` y `estados-propios`: los colores de los estados con los nombres del sistema nuevo (naranja, gris, celeste, rojo y lila, y un verde más hondo para En pausa).
- `lo-tengo` y `suscripciones`: el ámbar de los avisos pasa a ser el naranja del sistema nuevo.
- `acceso`: la pantalla de entrada; el nombre en el mensaje de registro cerrado, y Mis juegos como destino al ingresar.
- `pwa`: el nombre y el ícono de la app instalada.
- `avisos`: el nombre en la notificación de prueba.
- `importacion`: se llega desde la navegación, no desde Ajustes.

## Fuera de alcance

- **El armado de cada pantalla.** Mis juegos (`10b`), la ficha, ¿Lo tengo? y Agregar (`10c`), Importar, Suscripciones y Ajustes (`10d`) quedan como están, pero con los colores y las letras nuevos. Mientras tanto, la app se ve mezclada.
- **Las acciones propias de cada pantalla**, como Filtros en la biblioteca del celu. Quedan donde están hasta su etapa, salvo «Agregar juego», que pasa a las barras.
- **Las sugerencias del buscador y la pantalla de buscar del celu** (`10c`). En esta etapa, el buscador y la lupa llevan a ¿Lo tengo?, como hoy.
- **El tema claro (Selva de día).** Se prende en `10d`, cuando ya no quede ninguna pantalla vieja. Hasta entonces la app es siempre oscura, también con el sistema en modo claro.
- **Repartir Tiendas** (`10d`).
- **Tuki:** ninguna pantalla de esta etapa lo usa.
- **El código secreto** de la pantalla que no existe.
- **Un dominio propio.** Cuesta plata, y la dirección nueva sigue siendo de `vercel.app`, así que los mails siguen sin volver.

## Impact

- **Diseño:** `design/tukiteca/`. Primero hay que leer su `LEEME.md` y `guia.md`.
  - El marco se ve en `PC-MisJuegos.html`, `Celu-MisJuegos.html` y `Celu-SinConexion.html`.
  - Las pantallas propias de la etapa son `PC-Entrada.html`, `Celu-Entrada.html`, `PC-Error.html`, `Celu-Error.html`, `PC-NoExiste.html` y `Celu-NoExiste.html`.
  - Lo que no está dibujado sale de la guía: las ventanas medianas y Tiendas en el menú de Ajustes.
- **Tests:** el usuario dio su sí (18 de diciembre de 2026) para cambiar los e2e que dependen de lo que cambia:
  - «Biblioteca» como nombre de la sección;
  - el círculo con la inicial;
  - Importar y Tiendas en el menú de Ajustes;
  - los textos que dicen «Ludoteca»;
  - el corte de 768 px.

  Los e2e que se tocan pasan a leer sus textos del catálogo con `t()`, como pide `docs/ux-pendientes.md`. Cualquier otro test se cambia solo con un sí nuevo del usuario.
- **Colores sin migración:** los estados guardan claves de color (`lime`, `amber`, `gray`…), y lo único que cambia es el valor de cada clave.
- **Configuración externa,** que hace el usuario:
  - sumar `tukiteca.vercel.app` como dominio del proyecto en Vercel y hacer que la dirección anterior redirija a la nueva;
  - cambiar la Site URL y las Redirect URLs de Supabase;
  - sumar el origen nuevo en Google.

  El agente agrega los pasos a `docs/configuracion-externa.md`, revisa qué variables o textos nombran la dirección vieja, y frena antes de necesitar la configuración.
- **Al cambiar de dirección.** La app instalada, la sesión, la copia sin conexión y los avisos quedan atados a la dirección vieja.
  - **Antes del cambio:** conviene desactivar los avisos en cada dispositivo desde la dirección vieja. Si no, ese dispositivo recibe cada aviso dos veces.
  - **Después:** en cada dispositivo hay que instalar la app de nuevo, volver a ingresar y prender otra vez los avisos.
- **`openspec/config.yaml`:** el contexto pasa a nombrar `design/tukiteca/` y las etapas 10a a 10d.
- **`docs/decisiones.md` §5:** ya dice que a Importar se llega desde la navegación y nombra los colores de Dejado como rojo y lila.
