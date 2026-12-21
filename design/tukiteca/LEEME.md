# Diseño de Tukiteca (etapa 10)

El diseño del rediseño, de `10a-marco` a `10d-importar-suscripciones-y-ajustes`. Para lo que todavía no se rediseñó sigue valiendo el diseño viejo: `design/*.dc.html`, que se lee como explica `design/LEEME.md`.

Es una copia de lo que se diseñó en claude.ai. Si el diseño cambia allá, esta carpeta se vuelve a copiar entera: no se edita a mano.

## Qué hay y qué manda

| Carpeta o archivo | Qué tiene |
|---|---|
| [`guia.md`](guia.md) | Las reglas: voz, color, tipografía, reglas de pantalla, Tuki, dibujos, patrones, accesibilidad y el checklist. **Leerla primero.** |
| [`sistema/`](sistema/README.md) | Los valores exactos (`tokens.json` y `tokens.css`, en los dos temas) y los 18 componentes. Cada componente tiene su `README.md` (para qué es y sus reglas) y una `vista.html`, y sus props están en `componentes/index.d.ts`. |
| [`pantallas/`](pantallas/) | Cómo se arma cada pantalla, con sus casos extremos. Índice abajo. |
| [`assets/`](assets/) | El ícono de la app, las cinco poses de Tuki y los doce dibujos de videojuego, en SVG. Dónde va cada uno está en `guia.md`. |

- **El comportamiento lo dicen las specs** de cada etapa (`openspec/changes/…`). El diseño dice cómo se ve.
- **Los valores salen de `sistema/`.** Las pantallas los usan con nombres cortos (tabla abajo); si una pantalla y `sistema/` no coinciden, manda `sistema/`.
- **Si una pantalla choca con `guia.md`, manda la guía,** y se avisa para corregir el dibujo.

## Cómo leer las pantallas

- Cada `.html` es una pantalla estática, con los estilos en línea. Se abre en el navegador: PC a 1440 px de ancho, celu a 390 × 844.
- Las letras vienen de Google Fonts. Sin conexión se ven con las del sistema, pero los tamaños y pesos escritos valen igual.
- **Tema:** el primer `div` tiene la clase `noche` (Selva de noche). Cambiándola por `dia` se ve Selva de día.
- Los juegos, las horas y los puntajes son de ejemplo, y los `href="#"` no llevan a ningún lado.
- Lo que se repite en todas (la barra de arriba, la de abajo del celu) está dibujado igual en cada una.

Nombres cortos de las pantallas y su token en `sistema/tokens.css`:

| En las pantallas | En `sistema/` |
|---|---|
| `--bg`, `--surface`, `--raised` | `--bg`, `--surface`, `--surface-raised` |
| `--border`, `--border2` | `--border`, `--border-strong` |
| `--text`, `--soft`, `--muted` | `--text`, `--text-soft`, `--text-muted` |
| `--accent`, `--on-accent`, `--accent-text`, `--accent-bg`, `--accent-ring` | `--accent`, `--on-accent`, `--accent-text`, `--accent-bg`, `--shadow-accent-ring` |
| `--track`, `--track-border` | `--track`, `--track-border` |
| `--on`, `--on-text`, `--on-shadow` | `--selected`, `--on-selected`, `--shadow-selected` |
| `--nav-on` | `--nav-current` |
| `--focus`, `--check`, `--on-check`, `--skeleton` | los mismos |
| `--paused`, `--wish`, `--backlog`, `--fin`, `--drop`, `--tried` (y su `-bg`) | `--status-paused`, `--status-wish`, `--status-backlog`, `--status-finished`, `--status-dropped`, `--status-tried` (y su `-bg`) |
| `--drop` en un botón de peligro, `--on-drop` | `--danger`, `--on-danger` |
| `--overlay`, `--float` | `--overlay`, `--shadow-float` |

## Pantallas por etapa

### 10a · El marco

El marco está en todas las pantallas: la barra de arriba de PC (`PC-MisJuegos.html`), la barra de arriba y la de abajo del celu (`Celu-MisJuegos.html`) y la franja sin conexión (`Celu-SinConexion.html`). Además:

| Archivo | Qué muestra |
|---|---|
| `PC-Entrada.html` | La pantalla de entrada |
| `Celu-Entrada.html` | La entrada en el celu, con una cuenta sin acceso |
| `PC-Error.html`, `Celu-Error.html` | El error de carga: «Game over… por ahora» y «Reintentar» |
| `PC-NoExiste.html`, `Celu-NoExiste.html` | La pantalla que no existe, con el slime y el fantasma |

Lo que no está dibujado se resuelve con la guía y la spec: las ventanas medianas (de 1024 a 1279 px) y Tiendas en el menú de Ajustes.

### 10b · Mis juegos

Va en dos partes. Son de `10b2-seleccionar-varios` las pantallas de cambiar el estado, etiquetas, quitar y el aviso con «Deshacer» (`PC-CambiarEstado`, `PC-Etiquetas`, `PC-Quitar`, `PC-QuitarMuchos`, `PC-Aviso`, `Celu-CambiarEstado`, `Celu-Etiquetas`, `Celu-EtiquetasQuitar`, `Celu-Quitar` y `Celu-Aviso`), y las acciones nuevas de `PC-Seleccion` y `Celu-Seleccion`. Todo lo demás es de `10b1-mis-juegos`.

| Archivo | Qué muestra |
|---|---|
| `PC-MisJuegos.html` | La grilla, con el aviso de repetidos |
| `PC-AlBajar.html` | Al bajar: las barras fijas, con la etiqueta del puntaje prendida |
| `PC-Filtro.html` | Un filtro abierto (Tienda) |
| `PC-Estado.html` | Un estado puntual elegido |
| `PC-DosGrupos.html` | Estados de dos grupos a la vez, con «También» |
| `PC-Copias.html` | La ventanita de «2 copias» |
| `PC-Rango.html` | Un filtro de rango abierto (Duración) |
| `PC-MuchosEstados.html` | 20 estados en «Dejado», con «Más estados» |
| `PC-Orden.html` | Ordenar |
| `PC-Ocultos.html` | Mostrar ocultos, desde «Más filtros» |
| `PC-Seleccion.html` | Seleccionar |
| `PC-CambiarEstado.html` | Cambiar el estado de varios |
| `PC-Etiquetas.html` | Etiquetas a varios |
| `PC-Quitar.html` | Quitar 2 juegos |
| `PC-QuitarMuchos.html` | Quitar 50 juegos, con nombres largos |
| `PC-Repetidos.html` | La ventana de juegos repetidos |
| `PC-Aviso.html` | El aviso después de una acción, con «Deshacer» |
| `PC-Cargando.html` | Cargando |
| `PC-SinResultados.html` | Sin resultados |
| `Celu-MisJuegos.html` | La lista del celu |
| `Celu-AlBajar.html` | Al bajar, con la etiqueta del puntaje prendida |
| `Celu-Filtros.html`, `Celu-Ocultos.html` | La hoja de filtros, arriba y abajo de todo |
| `Celu-FiltrosEntera.html` | La hoja de filtros entera, con todos los filtros |
| `Celu-Orden.html` | Ordenar |
| `Celu-Seleccion.html` | Seleccionar, con la barra de acciones |
| `Celu-CambiarEstado.html` | Cambiar el estado de varios |
| `Celu-Etiquetas.html`, `Celu-EtiquetasQuitar.html` | Agregar y quitar etiquetas a varios |
| `Celu-Quitar.html` | Quitar 50 juegos, con nombres largos |
| `Celu-Repetidos.html` | La hoja de juegos repetidos |
| `Celu-Aviso.html` | El aviso después de una acción |
| `Celu-Cargando.html` | Cargando |
| `Celu-SinResultados.html` | Sin resultados |
| `Celu-Vacio.html` | Sin juegos todavía |

### 10c · Ficha, ¿Lo tengo? y Agregar

| Archivo | Qué muestra |
|---|---|
| `PC-Buscador.html` | Las sugerencias del buscador de arriba |
| `Celu-Buscar.html` | La pantalla de buscar del celu, con las sugerencias |

La ficha, ¿Lo tengo? y Agregar todavía no están dibujadas.

### 10d · Importar, Suscripciones y Ajustes

| Archivo | Qué muestra |
|---|---|
| `PC-TemaClaro.html`, `Celu-TemaClaro.html` | Selva de día, que se prende en esta etapa |

Importar, Suscripciones y Ajustes todavía no están dibujadas.
