## MODIFIED Requirements

### Requirement: Vista de la biblioteca
En pantallas de 700 px o más, el sistema SHALL mostrar Mis juegos como grilla de portadas; en pantallas más angostas, como lista. Lo mismo vale mientras carga y al seleccionar juegos. Cada juego SHALL mostrar su portada, su título, sus horas jugadas, su estado, su puntaje si tiene y sus copias.

De 700 a 1023 px, la grilla SHALL tener 3 o 4 columnas, y lo demás sigue como en el celu: la fila con «Filtros», el orden y «Seleccionar», las hojas y la barra de secciones de abajo.

#### Scenario: Grilla en la PC
- **WHEN** el usuario abre Mis juegos en 1440 px
- **THEN** ve una grilla de portadas con el puntaje sobre la portada y, debajo, el título con las horas, el estado y las copias de cada juego

#### Scenario: Lista en el celu
- **WHEN** el usuario abre Mis juegos en 390 px
- **THEN** ve una lista con la portada chica y, al lado, el título con las horas, el estado con el puntaje y las copias de cada juego

#### Scenario: Grilla en una tablet
- **WHEN** el usuario abre Mis juegos en una ventana de 700 px y en una de 1023 px
- **THEN** ve la grilla de portadas con 3 columnas en la primera y 4 en la segunda, «Filtros» arriba y la barra de secciones abajo

### Requirement: Copias en la tarjeta
Cada juego SHALL decir en un solo renglón cómo lo tiene el usuario:

- con una copia vigente, el nombre de la tienda;
- con dos o más, cuántas («2 copias»);
- sin copias, «Sin copias»;
- si ya no tiene ninguna de las que tuvo, «Ya no lo tenés».

Al pasar el mouse o tocar ese renglón en un juego con copias, el sistema SHALL mostrar una ventanita con cada copia: su tienda y su tipo, o el detalle si es Otro. Las copias que ya no tiene se ven tachadas.

#### Scenario: Copia de suscripción
- **WHEN** Forza Horizon 5 tiene una copia Suscripción en Game Pass y el usuario pasa el mouse por «Game Pass»
- **THEN** la ventanita dice «Game Pass» y «Suscripción»

#### Scenario: Copia de otro tipo
- **WHEN** Celeste tiene una copia Otro en Steam con el detalle «Regalo» y el usuario toca «Steam»
- **THEN** la ventanita dice «Steam» y «Regalo»

#### Scenario: Juego sin copias
- **WHEN** un juego en «Backlog» no tiene copias
- **THEN** muestra «Sin copias», sin ventanita, y la portada con borde punteado

#### Scenario: Dos copias
- **WHEN** Civilization VI está gratis en Epic Games y comprado en Steam, y el usuario toca «2 copias» en el celu
- **THEN** ve una ventanita con «Epic Games · Gratis» y «Steam · Comprado», y no se abre la ficha

### Requirement: Resumen de la biblioteca
Arriba de Mis juegos, debajo de «TU LILARKA» y del título, el sistema SHALL mostrar cuántos juegos tiene el usuario, en cuántas tiendas, cuántos hay en «Quiero jugarlo» y cuántos ya no tiene. Los juegos ocultos no se cuentan.

#### Scenario: Resumen
- **WHEN** el usuario tiene 14 juegos con copias vigentes en 7 tiendas, 1 en «Quiero jugarlo» y 1 sin copias vigentes
- **THEN** ve «14 juegos en 7 tiendas · 1 en «Quiero jugarlo» · 1 que ya no tenés»

### Requirement: Filtro por estado
En la PC, el sistema SHALL mostrar los grupos de estados (Todos, En curso, Sin empezar, Terminado y Dejado) con su cantidad de juegos. Al elegir un grupo SHALL aparecer debajo un renglón con sus estados.

«Todos» quita el filtro. En el celu, los estados se eligen en la hoja de filtros, en «¿En qué estado?», y se pueden combinar de cualquier grupo.

#### Scenario: Grupo entero
- **WHEN** el usuario elige el grupo «Dejado»
- **THEN** ve solo los juegos en «Abandonado» y «Lo probé»

#### Scenario: Varios estados
- **WHEN** el usuario elige «Quiero jugarlo» y «Backlog»
- **THEN** ve los juegos que están en cualquiera de los dos

#### Scenario: Volver a Todos
- **WHEN** el usuario tiene elegidos «En pausa» y «Lo probé», y toca «Todos»
- **THEN** ve todos sus juegos y ningún estado queda elegido

### Requirement: Filtros según el ancho
En pantallas de 1024 px o más, los filtros SHALL estar en una barra arriba de la grilla, cada uno con su menú: Tienda, Cómo lo tenés, Duración, Horas jugadas, Puntaje, Etiquetas y Más filtros, que tiene las marcas y los ocultos. En pantallas más angostas, SHALL estar todos en una hoja que se abre con «Filtros», con «Limpiar» y un botón que dice cuántos juegos se van a ver. Con filtros elegidos, el botón «Filtros» SHALL decir cuántos hay activos: uno por filtro, tenga una opción elegida o varias.

#### Scenario: Pantalla de filtros del celu
- **WHEN** el usuario elige filtros en el celu
- **THEN** el botón de abajo dice, por ejemplo, «Ver 5 juegos», con la cantidad que cumple los filtros

#### Scenario: Los mismos filtros en el celu
- **WHEN** el usuario abre «Filtros» en 390 px
- **THEN** puede filtrar por título, estado, tienda, tipo de copia, duración, horas jugadas, puntaje, etiquetas, marcas y ocultos, con los «desde» y «hasta» de cada rango

#### Scenario: Cuántos filtros hay en el celu
- **WHEN** el usuario tiene elegidas la tienda «Steam» y la marca «Sin fin» y cierra la hoja
- **THEN** el botón «Filtros» muestra un 2

#### Scenario: El campo del título en una ventana mediana
- **WHEN** el usuario abre Mis juegos en una ventana de 1024 px o de 1032 px con más de 400 juegos
- **THEN** el texto «Filtrar por título…» se lee entero

#### Scenario: Un filtro en la PC
- **WHEN** el usuario abre «Duración» en 1440 px y toca «5–15 h»
- **THEN** los campos quedan en 5 y 15 y la grilla se filtra sin cerrar el menú

### Requirement: Sin resultados
Si ningún juego cumple los filtros, el sistema SHALL decirlo con el fantasma y ofrecer limpiar todos los filtros.

#### Scenario: Combinación vacía
- **WHEN** ningún juego cumple los filtros elegidos
- **THEN** ve el fantasma, «No hay juegos con esta combinación de filtros.» y el botón «Limpiar filtros»

## ADDED Requirements

### Requirement: Estados de varios grupos
En la PC, con estados elegidos SHALL verse los juegos que están en cualquiera de ellos, sean del grupo que sean. Los elegidos de los grupos que no están abiertos SHALL quedar en el mismo renglón, después de «También», cada uno con su «×» para sacarlo; los que no entran van a «y N más» (ver «El renglón repartido con «También»»). Abrir otro grupo MUST NOT cambiar la lista hasta elegir uno de sus estados; si no hay ninguno elegido, el grupo abierto se ve entero.

#### Scenario: Estados de dos grupos
- **WHEN** el usuario elige «Lo probé» en Dejado, abre En curso y elige «En pausa»
- **THEN** ve los juegos en «Lo probé» y los juegos en «En pausa», y el renglón dice «También» con «Lo probé»

#### Scenario: Abrir otro grupo con un estado elegido
- **WHEN** el usuario eligió «Lo probé» y abre En curso, sin elegir ningún estado
- **THEN** ve los estados de En curso para elegir y la lista sigue mostrando los juegos en «Lo probé»

#### Scenario: Sacar un estado de otro grupo
- **WHEN** el usuario tiene elegidos «En pausa» y «Lo probé», y toca la «×» de «Lo probé»
- **THEN** ve solo los juegos en «En pausa»

#### Scenario: Cambiar de grupo sin estados elegidos
- **WHEN** el usuario abrió Dejado, sin elegir ningún estado, y abre En curso
- **THEN** ve solo los juegos de En curso

#### Scenario: Sumar un grupo entero
- **WHEN** el usuario tiene elegido «Lo probé», abre En curso y toca «Todo «En curso»»
- **THEN** ve los juegos en «Lo probé» y todos los de En curso

### Requirement: Todos los juegos con el mismo alto
Las tarjetas de la grilla SHALL medir todas lo mismo, y también las filas de la lista: tres renglones fijos, tengan lo que tengan. Lo que no entra se corta con «…». Las horas se escriben con separador de miles según el idioma.

#### Scenario: Título largo
- **WHEN** el usuario tiene Ori and the Will of the Wisps y Hades en la misma fila de la grilla
- **THEN** el título de Ori and the Will of the Wisps se corta con «…» antes de las horas y las dos tarjetas miden lo mismo

#### Scenario: Mil horas
- **WHEN** Hades tiene 1024 h jugadas y la app está en español
- **THEN** su tarjeta dice «1.024 h» en el renglón del título

### Requirement: Barras fijas al bajar
Al bajar por Mis juegos, los controles SHALL quedar fijos debajo de la barra de arriba: en la PC, los estados y los filtros; en el celu, Filtros, el orden y Seleccionar. El título y el resumen se van.

#### Scenario: Al bajar con muchos juegos
- **WHEN** el usuario tiene 214 juegos y baja hasta la mitad de Mis juegos en 1440 px
- **THEN** sigue viendo los estados y los filtros, y el título «Mis juegos» ya no

#### Scenario: Al bajar en la lista del celu
- **WHEN** el usuario tiene 214 juegos y baja por Mis juegos en 390 px
- **THEN** sigue viendo «Filtros», el orden y «Seleccionar»

### Requirement: Un renglón de estados
En la PC, los estados del grupo abierto SHALL ocupar un solo renglón, siempre, sin deslizarse ni bajar a otro. Entran primero los elegidos, y los que no entran SHALL ir a «Más estados», con cuántos son. Si uno de los que no entran está elegido, «Más estados» SHALL verse marcado y en su menú ese estado aparece elegido. Los estados sin juegos no aparecen.

#### Scenario: Veinte estados en Dejado
- **WHEN** el usuario tiene 20 estados con juegos en Dejado y abre ese grupo en 1440 px
- **THEN** ve los que entran en un renglón y «Más estados» con los que faltan

#### Scenario: Elegir uno de «Más estados»
- **WHEN** el usuario elige en «Más estados» un estado que no entraba en el renglón
- **THEN** ese estado pasa a verse elegido en el renglón, delante de los que no están elegidos

#### Scenario: Muchos elegidos en el grupo abierto
- **WHEN** el usuario elige 12 estados de Dejado, que no entran en un renglón de 1440 px
- **THEN** ve los primeros en el renglón, y «Más estados» marcado, con los demás elegidos en su menú

### Requirement: El renglón repartido con «También»
Los estados del grupo abierto y los de «También» SHALL repartirse el mismo renglón: cada lado tiene asegurada la mitad y, si no la usa, el otro la aprovecha. Los de «También» que no entran SHALL ir a un botón «y N más», con un menú que los lista y deja sacarlos de a uno.

#### Scenario: Muchos elegidos en otro grupo
- **WHEN** el usuario tiene elegidos 12 estados de Dejado y abre En curso en 1440 px
- **THEN** ve los estados de En curso y «También» en un solo renglón, y los que no entran están en «y N más»

#### Scenario: Sacar uno de «y N más»
- **WHEN** el usuario abre «y N más» y toca uno de sus estados
- **THEN** ese estado deja de estar elegido, la lista se actualiza y el menú sigue abierto con los que quedan

#### Scenario: Los dos lados llenos
- **WHEN** ni los estados del grupo abierto ni los de «También» entran en su mitad del renglón
- **THEN** cada lado usa su mitad, con «Más estados» en uno y «y N más» en el otro

### Requirement: Un filtro activo dice qué filtra
En la PC, un filtro con una sola opción elegida SHALL decir cuál es, y con varias, cuántas. Un rango dice sus números. «Más filtros», que junta varios, SHALL decir cuántos de los suyos están activos. Con algún filtro activo SHALL aparecer «Limpiar filtros», que los quita todos, también los de estado y el del título.

«Mostrar ocultos» y «Solo ocultos» cuentan como un filtro activo, y «Limpiar filtros» los vuelve a «No mostrar».

#### Scenario: Una tienda
- **WHEN** el usuario elige «Steam» en Tienda
- **THEN** el filtro dice «Tienda: Steam»

#### Scenario: Tres tiendas
- **WHEN** el usuario elige «Steam», «GOG» y «Epic Games» en Tienda
- **THEN** el filtro dice «Tienda · 3»

#### Scenario: Limpiar
- **WHEN** el usuario tiene elegidos «En pausa» y la tienda «Steam», y toca «Limpiar filtros»
- **THEN** ve todos sus juegos y «Limpiar filtros» desaparece

#### Scenario: Limpiar con los ocultos a la vista
- **WHEN** el usuario elige «Mostrar ocultos» en «Más filtros» en 1440 px, y después toca «Limpiar filtros»
- **THEN** antes de limpiar el filtro dice «Más filtros · 1», y después los ocultos dejan de verse

### Requirement: Orden en el celu
En pantallas de menos de 1024 px, el orden SHALL elegirse en una hoja con las cinco opciones. Al elegir una, la lista cambia en el momento.

#### Scenario: Ordenar por puntaje en el celu
- **WHEN** el usuario toca el orden en 390 px y elige «Mi puntaje»
- **THEN** la lista queda ordenada por puntaje y el botón dice el orden elegido

### Requirement: Etiquetas en orden alfabético
El filtro por etiqueta SHALL ofrecer las etiquetas en orden alfabético, sin distinguir mayúsculas ni tildes.

#### Scenario: Índice e Indie
- **WHEN** el usuario tiene las etiquetas «Narrativo», «Indie», «Índice» y «cooperativo»
- **THEN** el filtro las ofrece así: «cooperativo», «Índice», «Indie» y «Narrativo»

### Requirement: Mientras carga
Al llegar a Mis juegos desde otra pantalla de la app, mientras llegan los juegos, el sistema SHALL mostrar las barras de la app, bloques con la forma de los juegos en ese ancho (tarjetas o filas) y a Tuki dormido con un consejo. Con «reducir movimiento», los bloques MUST quedar quietos.

Al abrir la app o al recargar vale «Página lenta» (`pwa`): se espera a que lleguen los juegos y, pasado el tiempo máximo, se muestra la copia guardada.

#### Scenario: Conexión lenta
- **WHEN** el usuario está en Suscripciones, toca «Mis juegos» y los datos tardan en llegar
- **THEN** ve las barras, bloques con la forma de las tarjetas y un consejo al lado de Tuki dormido

### Requirement: Sin juegos todavía
Si el usuario no cargó ningún juego, Mis juegos SHALL mostrar el cofre, «Tu cofre está vacío» y las opciones «Agregar juego» e «Importar tu biblioteca», sin los estados, los filtros ni el orden.

#### Scenario: Cuenta nueva
- **WHEN** un usuario sin juegos abre Mis juegos
- **THEN** ve el cofre, «Tu cofre está vacío», «Agregar juego» e «Importar tu biblioteca», y no ve los filtros
