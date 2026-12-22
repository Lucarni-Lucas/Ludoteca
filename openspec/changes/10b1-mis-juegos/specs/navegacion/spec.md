## ADDED Requirements

### Requirement: Tamaño según la pantalla
Hasta 1536 px de ancho de ventana, todas las pantallas SHALL medir lo mismo que en el diseño. Desde ahí, las letras, los espacios, los botones, los dibujos y las portadas SHALL crecer juntos, en proporción al ancho: 1,25 veces en 1920 px. En una ventana muy ancha para su alto, el tamaño SHALL salir del alto. Las líneas finas no cambian.

#### Scenario: Notebook de 1440 px
- **WHEN** el usuario abre Mis juegos en una ventana de 1440 px
- **THEN** el botón de un filtro mide 36 px de alto, como en el diseño

#### Scenario: Monitor de 1920 px
- **WHEN** el usuario abre Mis juegos en una ventana de 1920 × 912 px
- **THEN** el botón de un filtro mide 45 px de alto, y la grilla tiene las mismas 6 columnas que en 1440 px

#### Scenario: Monitor ultraancho
- **WHEN** el usuario abre Mis juegos en una ventana de 3440 × 1300 px
- **THEN** el tamaño sale del alto de la ventana, y arriba de los juegos se siguen viendo el título y los filtros sin ocupar más que en 1920 px

#### Scenario: Zoom del navegador
- **WHEN** el usuario pone el zoom en 150 % o en 200 % en un monitor de 1920 px
- **THEN** todo se ve más grande, nada queda afuera de la pantalla y no aparece desplazamiento horizontal
