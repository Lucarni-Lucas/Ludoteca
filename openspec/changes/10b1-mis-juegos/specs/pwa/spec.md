## ADDED Requirements

### Requirement: Copia desde la primera visita
Desde la primera vez que el usuario entra con conexión en un dispositivo, el sistema SHALL guardar la copia para usar la app sin conexión, sin que tenga que recargar la página ni volver a abrirla.

#### Scenario: La primera visita
- **WHEN** el usuario entra por primera vez en un dispositivo y su biblioteca se abre justo mientras la app se prepara para funcionar sin conexión
- **THEN** la copia se guarda igual, sin recargar la página
