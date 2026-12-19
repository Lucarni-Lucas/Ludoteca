## MODIFIED Requirements

### Requirement: Acceso a la importación
El sistema SHALL ofrecer la importación como la sección Importar de la navegación y, con la biblioteca vacía, desde el aviso de Mis juegos, junto a agregar un juego.

#### Scenario: Desde la navegación
- **WHEN** el usuario toca «Importar» en la barra de arriba de la PC
- **THEN** ve la importación y la sección Importar queda marcada

#### Scenario: Biblioteca vacía
- **WHEN** el usuario todavía no cargó ningún juego y abre Mis juegos
- **THEN** ve «Agregá tu primer juego» y «Importar tu biblioteca»
