## MODIFIED Requirements

### Requirement: Marca «Ya no lo tengo»
El sistema SHALL permitir marcar una copia como «Ya no lo tengo», con fecha y motivo (Salí de la familia, Terminó la suscripción, Salió del catálogo, Lo vendí u Otro). La copia MUST conservar su tipo original, y su detalle si es de tipo Otro.

#### Scenario: Copia vendida
- **WHEN** el usuario marca su copia física de un juego como «Ya no lo tengo» con el motivo «Lo vendí»
- **THEN** la copia se ve tachada como «Físico · ya no» y conserva su tipo y su fecha original

#### Scenario: Salió del catálogo
- **WHEN** Hi-Fi Rush sale de Game Pass mientras el usuario sigue suscripto, y el usuario marca su copia como «Ya no lo tengo» con el motivo «Salió del catálogo»
- **THEN** la copia queda marcada con ese motivo y sigue vinculada a Game Pass
