# Proposal

## Why

Las categorías clásicas son rígidas: el usuario quiere nombrar y ordenar sus propios estados, anotar por qué dejó un juego, y llevar un diario de lo que juega. Además, las horas jugadas de los juegos que ninguna tienda informa (Switch, itch.io, Game Pass) solo pueden salir de lo que el usuario anote.

## What Changes

- Diario de cada juego: «Anotar en el diario» con fecha, tiempo jugado opcional y texto opcional (con tiempo es una sesión; sin tiempo, una nota), más los cambios de estado, con la entrada más nueva arriba. Nota opcional también desde el formulario de agregar.
- Regla única de horas jugadas: total a mano (se carga desde `02-nucleo-biblioteca`), o lo que informen las tiendas, o la suma de las sesiones.
- Estados editables (renombrar, ordenar, desactivar, crear y borrar los propios) dentro de los grupos fijos; cada estado toma el color de su grupo. Motivos editables.
- Formulario opcional solo al pasar un juego a «Abandonado»: motivos y nota, con «Saltear»; las horas se guardan solas. En la biblioteca, un ícono «i» con el motivo.
- Reseña y etiquetas libres, con un filtro por etiqueta en la biblioteca.
- Etiquetas del puntaje: rangos y nombres fijos, con un interruptor en Ajustes para mostrarlas, apagado por defecto.

## Capabilities

### New Capabilities
- `diario`: lo anotado en el diario, el historial de cambios de estado y el cálculo de las horas jugadas.
- `estados-propios`: personalizar estados y motivos, y el formulario al abandonar un juego.
- `resena-y-etiquetas`: reseña en texto libre y etiquetas por juego.

### Modified Capabilities
- `puntaje`: la etiqueta de cada rango, opcional.
- `biblioteca`: filtro por etiqueta.

## Impact

- Usa el registro de cambios de estado que se guarda desde `02-nucleo-biblioteca` y los ajustes de la cuenta que crea `03-idiomas`.
- Referencias de diseño: `design/Escritorio-Juego.dc.html`, `design/Movil-Juego.dc.html`, `design/Escritorio-Estado.dc.html`, `design/Movil-Estado.dc.html`, `design/Escritorio-Estados.dc.html` y `design/Movil-Estados.dc.html`. Diferencias ya decididas: sin selector de color de los estados, sin formulario al pausar y sin renombrar las etiquetas del puntaje.
