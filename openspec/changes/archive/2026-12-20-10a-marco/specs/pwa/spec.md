## MODIFIED Requirements

### Requirement: App instalable
Tukiteca SHALL poder instalarse en Android, iPhone y la PC con el nombre «Tukiteca», el ícono del cofre y el fondo oscuro de Selva de noche, y abrirse sin la barra del navegador. En la PC se abre en su propia ventana, que se puede mover, achicar y maximizar, con su ícono en la barra de tareas.

#### Scenario: Instalar en Android
- **WHEN** el usuario abre Tukiteca en Chrome de Android y elige «Instalar app»
- **THEN** aparece el ícono del cofre con el nombre «Tukiteca» en el inicio, y al abrirla no se ve la barra del navegador

#### Scenario: Instalar en iPhone
- **WHEN** el usuario elige «Agregar a inicio» en Safari
- **THEN** aparece el ícono del cofre con el nombre «Tukiteca» en el inicio

#### Scenario: Instalar en la PC
- **WHEN** el usuario instala Tukiteca desde Chrome o Edge en la PC
- **THEN** la app se abre en su propia ventana, sin la barra del navegador, y tiene el ícono del cofre en la barra de tareas

### Requirement: Instalar desde Ajustes
Ajustes SHALL ofrecer «Instalar la app»: en Android y en la PC, un botón que abre la instalación del navegador; en iPhone, los pasos para agregarla a inicio desde Safari. Si la app ya está instalada, no se muestra. Si el navegador no permite instalarla, dice en qué navegadores se puede.

#### Scenario: Instalar desde Ajustes
- **WHEN** el usuario abre Ajustes en Chrome de Android y toca «Instalar la app»
- **THEN** se abre la instalación del navegador

#### Scenario: Pasos en iPhone
- **WHEN** el usuario abre Ajustes en Safari de iPhone
- **THEN** ve los pasos para agregar Tukiteca a inicio, en lugar del botón

#### Scenario: Ya instalada
- **WHEN** el usuario abre Ajustes desde la app instalada
- **THEN** no ve «Instalar la app»
