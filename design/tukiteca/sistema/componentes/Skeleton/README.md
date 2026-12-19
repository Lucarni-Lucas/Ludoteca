# Skeleton

Mientras carga: bloques del tamaño de lo que va a aparecer, y un consejo como en los juegos.

## Cómo se ve

- **Bloques** en `skeleton`, con la misma forma que lo que reemplazan: la portada con su radio, una línea por renglón y la píldora del estado.
- **El consejo** arriba de los bloques: un círculo que gira en `accent-text` y el texto en `text-muted`: «Consejo: podés traer tu biblioteca de Steam desde Importar.»
- La barra de arriba y los filtros se ven desde el principio; solo carga lo que depende de los datos.

## Reglas

- La zona que carga tiene `aria-busy="true"`; el consejo, `role="status"`.
- **Si el sistema pide reducir el movimiento, el círculo no gira.**
- Al lado del consejo puede ir Tuki dormido (`tuki-dormido.svg`, en el grupo «Tuki»).

## Lo que pone quien lo usa

Qué forma tienen los bloques (grilla o lista) y el consejo.
