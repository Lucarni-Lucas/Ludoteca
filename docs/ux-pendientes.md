# Pendientes de la interfaz

Lo que funciona pero no convence de la interfaz. No se arregla en cada etapa: es la entrada de `10-rediseno`, que se hace con todas las pantallas construidas.

Cómo anotar: una línea por cosa, en la sección de su pantalla, con qué pasa y por qué molesta. Si se te ocurre cómo arreglarlo, sumalo después de « → ». Lo que no funciona (un error, algo que no guarda) no va acá: eso se arregla en la etapa en curso.

## General

- Muchos botones no se entienden a primera vista: les falta una ayuda «?» o un nombre más claro.
- Textos en inglés que suenan forzados, por traducción literal. → Pasar todo `en.json` por una revisión de estilo. Ejemplos: «Add by hand» → «Add manually»; «BY HAND» → «MANUAL»; «Enter the hours played, from 0 up» → «Enter 0 or more hours».
- Al rediseñar, los e2e existentes pasan a leer sus textos del catálogo con t(), en vez de frases en español escritas a mano.
- La interfaz tiene que explicarse sola: cada grupo o sección, una pregunta corta; cada acción, un nombre que diga qué hace. Los usuarios leen poco: no depender de párrafos de explicación ni de «?» en todos lados.
- Importar está escondido: se llega desde Ajustes o desde Tiendas. → Ponerlo en la navegación de arriba (y en la de abajo del celu), junto a Biblioteca y Tiendas.
- A Ajustes solo se llega desde el círculo con la inicial. → Un botón con un engranaje en la barra de arriba, junto a Biblioteca, ¿Lo tengo?, etc.
- Idea para después de que la prueben otras personas: renombrar las etiquetas del puntaje («Excelente» → «Joya»). Se sacó de `07` por ahora.
- Buscador de la barra de arriba (el que está en todas las pestañas): hoy no sugiere nada mientras escribís. → Al escribir, hasta 3 juegos de tu biblioteca (tocar uno abre su ficha). Si lo que buscás no está en tu biblioteca, hasta 3 resultados de IGDB, cada uno con un «+» verde a la derecha que abre el formulario de agregar juego como ventana, en la misma pestaña donde estés. No filtra la grilla: eso lo hace el buscador propio de la Biblioteca. (A definir: si los de IGDB aparecen solo cuando no hay coincidencias en tu biblioteca o siempre debajo.)
- Prueba de claridad, también para el diseño en Claude Design: poner la interfaz en un idioma que no conocés y ver si los botones y los símbolos alcanzan para entender qué hace cada cosa. No es la prueba definitiva, pero si más o menos la pasa, va por buen camino.
- Nombre visible, ícono y dirección más propios: un nombre simple, atrapante y fácil de recordar, y un ícono que lo represente. El proyecto y el repo siguen llamándose Ludoteca. → Si la dirección sigue siendo gratis, es un subdominio nuevo de `vercel.app`; un dominio propio se paga.

## Biblioteca (`/library`)

- No convence la organización general de la pantalla.

- Las etiquetas de copias de cada tarjeta ocupan distinto alto según cuántas tiendas tenga el juego, y la grilla queda despareja. → En vez de listar las tiendas: «Sin copias» o «N copias», y al dejar el mouse encima (o tocar, en el celu) aparece una ventanita con dónde las tenés.
- El bloque «Dónde comprarlo» debajo de la tarjeta ocupa mucho y deja las filas de la grilla con separaciones distintas. → En la tarjeta, solo un ícono chico de carrito en la misma fila de etiquetas (sin sumar alto), y al pasar el mouse (o tocar, en el celu) aparece una ventanita con dónde comprarlo y el precio. Completo, en la ficha y en «¿Lo tengo?».
- La etiqueta del puntaje («6.2/10 · Pasable») le come lugar al título en la tarjeta («Petit Pla...»). Que se corten los nombres muy largos está bien, pero el puntaje y su etiqueta no tienen que ocupar todo el espacio.
- Hay tarjetas donde el estado y las horas no entran en el mismo renglón (por ejemplo «Quiero jugarlo» y «Sin empezar» en Limbo). → Todas las tarjetas con la misma estructura y el mismo alto.

## Ficha de un juego (`/games/[id]`)

- «Editar» en la duración y «Editar» junto a «Actualizar datos» llevan al mismo lugar.
- «Actualizar datos» parece no hacer nada: no avisa si trajo algo nuevo o si ya estaba al día.
- Demasiados botones sueltos y poco explicativos.

## Importar (`/import`)

- Juegos con nombres muy largos o con muchas versiones: los candidatos se cortan o bajan de renglón y queda desprolijo. → Pensar candidatos en tarjetas o en una lista vertical.
- Los avisos de cada acción tienen que verse cerca de donde tocaste, no arriba de todo.
- Lo que no se importa se mezcla con lo que sí en «Listos para importar». → Una pestaña propia dentro de «Listos para importar», con la portada (si la tiene) y la marca de «no se importa» en rojo.
- Las portadas de la revisión son muy chicas: cuesta distinguir qué juego es, en todos los grupos y en los candidatos. → Portadas más grandes en toda la importación.

## Tiendas (`/stores`)

- La pantalla aporta poco: «Importadas o a mano» repite lo que ya se ve en la biblioteca (cuántos juegos hay en cada tienda), con un botón por tienda que lleva a Importar o a agregar un juego (que ya está arriba siempre), y «Sin conectar» lista tiendas donde no hay juegos. Lo único útil es la tarjeta de Steam (sincronizar, desconectar) y el panel de la familia. → Pensar si Tiendas desaparece: la tarjeta de Steam pasa a Importar y el panel de la familia («Salí de la familia»), quizás a Ajustes › Cuenta; si no, se piensa otro lugar.

## ¿Lo tengo? (`/check`)

- Cuando el juego no está en la biblioteca, «Agregar a tu biblioteca» y «Ya lo tengo en otro lado» llevan los dos a «Agregar juego» y solo cambia si aparece una fila de copia: hacen casi lo mismo. → Dejar solo «Agregar a tu biblioteca», que abre «Agregar juego» con el nombre buscado; ahí se cargan las copias si lo tenés.

## Agregar juego (`/add`)

## Suscripciones (`/subscriptions`)

- «Terminar» una suscripción está adentro de «Editar»: cuesta encontrarlo. → Que esté más a mano, en la tarjeta de cada suscripción.
- «Vincular juegos» solo ofrece las copias de tipo Suscripción que ya existen: para vincular un juego hay que ir antes a su ficha y agregarle la copia. → Poder vincular desde la suscripción cualquier juego de la biblioteca, creando ahí mismo su copia Suscripción.

## Ajustes › Avisos (`/settings/notices`)

- Mientras el navegador no tiene listo el service worker (hasta 10 s, o si no se registró), «Este dispositivo» muestra solo el título. → Un texto de «Revisando este navegador…» mientras tanto.

## Otras pantallas
