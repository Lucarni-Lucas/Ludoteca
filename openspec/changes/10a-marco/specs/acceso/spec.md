## MODIFIED Requirements

### Requirement: Ingreso con Google
El sistema SHALL permitir ingresar con una cuenta de Google y, al terminar, llevar al usuario a Mis juegos o a la pantalla que había pedido.

#### Scenario: Ingreso de un usuario permitido
- **WHEN** un usuario cuyo mail está en la lista de permitidos ingresa con Google
- **THEN** entra a Mis juegos con su sesión iniciada

#### Scenario: Vuelve a la pantalla pedida
- **WHEN** un usuario sin sesión abre el link de la ficha de un juego e ingresa con Google
- **THEN** después de ingresar ve esa ficha

### Requirement: Registro cerrado
El sistema MUST rechazar el ingreso de cualquier mail que no esté en la lista de mails permitidos, sin crear datos para esa cuenta.

#### Scenario: Mail no permitido
- **WHEN** alguien ingresa con un mail de Google que no está en la lista de permitidos
- **THEN** ve el mensaje «Esta cuenta no tiene acceso a Tukiteca.»
- **AND** no se crea ningún dato para esa cuenta

## ADDED Requirements

### Requirement: Pantalla de entrada
La pantalla de ingreso SHALL mostrar, sin las barras de la app:

- el logo de Tukiteca;
- la llave;
- «Ingresá a Tukiteca»;
- «Tus juegos, tus tiendas y tus suscripciones, en un solo lugar.»;
- el botón «Ingresar con Google».

Si el ingreso falla, el aviso SHALL aparecer arriba del botón.

#### Scenario: Entrada en el celu
- **WHEN** alguien sin sesión abre la app en un celu de 390 px
- **THEN** ve la llave, «Ingresá a Tukiteca», «Tus juegos, tus tiendas y tus suscripciones, en un solo lugar.» y «Ingresar con Google», sin las barras de la app

#### Scenario: Cuenta sin acceso
- **WHEN** alguien ingresa con un mail de Google que no está en la lista de permitidos
- **THEN** ve «Esta cuenta no tiene acceso a Tukiteca.» arriba del botón «Ingresar con Google»
