## MODIFIED Requirements

### Requirement: Búsqueda en IGDB mientras se escribe
El sistema SHALL buscar en IGDB a partir de 2 letras y mostrar, por cada resultado, portada o iniciales, título y año. Un juego cuyo nombre empieza con lo escrito MUST aparecer, también cuando lo escrito corta una palabra a la mitad, y primero que los que solo contienen esas palabras.

#### Scenario: Sugerencias desde tres letras
- **WHEN** el usuario escribe «hol» en «Agregar juego»
- **THEN** ve resultados como «Hollow Knight · 2017» y «Hollow Knight: Silksong · 2025»

#### Scenario: Palabra a medio escribir
- **WHEN** el usuario escribe «holl», «hollo» o «hollow kni»
- **THEN** Hollow Knight aparece entre los primeros resultados

#### Scenario: Primero lo que empieza igual
- **WHEN** el usuario escribe «hollow knight»
- **THEN** Hollow Knight y Hollow Knight: Silksong aparecen antes que «Hollow World: Dark Knight»

#### Scenario: Texto demasiado corto
- **WHEN** el usuario escribió una sola letra
- **THEN** no se busca y ve «Escribí al menos 2 letras»
