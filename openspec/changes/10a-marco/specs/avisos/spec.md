## MODIFIED Requirements

### Requirement: Notificaciones en cada dispositivo
Las notificaciones SHALL activarse en cada dispositivo, desde Ajustes › Avisos, y el permiso del navegador se pide recién al activarlas. Si el dispositivo no las permite o el permiso está negado, MUST explicar qué hacer. Si no están activadas en ningún dispositivo, Ajustes › Avisos lo dice. El usuario MUST poder desactivarlas en un dispositivo y mandarse una notificación de prueba.

#### Scenario: Activar en el celu
- **WHEN** el usuario toca «Recibir avisos en este dispositivo» en su celu y acepta el permiso
- **THEN** los avisos le llegan al celu, y a la PC no hasta que los active ahí

#### Scenario: iPhone sin instalar
- **WHEN** el usuario quiere activar los avisos en un iPhone sin haber instalado la app
- **THEN** ve que en iPhone las notificaciones solo funcionan con la app instalada, con el acceso a «Instalar la app»

#### Scenario: Permiso negado
- **WHEN** el usuario negó el permiso de notificaciones en el navegador
- **THEN** ve que tiene que volver a permitirlas desde la configuración del navegador para ese sitio

#### Scenario: Ningún dispositivo
- **WHEN** el usuario no activó los avisos en ningún dispositivo
- **THEN** Ajustes › Avisos dice «Todavía no activaste los avisos en ningún dispositivo: no te va a llegar ninguno»

#### Scenario: Desactivar en un dispositivo
- **WHEN** el usuario activó los avisos en el celu y en la PC, y los desactiva en la PC
- **THEN** los avisos siguientes llegan solo al celu

#### Scenario: Notificación de prueba
- **WHEN** el usuario toca «Mandar una de prueba» en el celu
- **THEN** le llega al celu «Las notificaciones de Tukiteca andan»
