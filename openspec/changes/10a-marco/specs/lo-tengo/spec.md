## MODIFIED Requirements

### Requirement: Veredicto
El sistema SHALL responder con el primer veredicto que corresponda: «Ya lo tenés» si es propio; «Prestado por tu familia» si tiene una copia Familia vigente; «Por suscripción» si tiene una copia Suscripción vigente; «Ya no lo tenés» si solo tiene copias marcadas; «No lo tenés» si no tiene copias.

#### Scenario: Propio
- **WHEN** el usuario busca Hades, que tiene en Steam comprado
- **THEN** el veredicto es «Ya lo tenés», en verde lima

#### Scenario: Prestado por la familia
- **WHEN** el usuario busca Portal 2, que solo tiene por la familia de Steam
- **THEN** el veredicto es «Prestado por tu familia», en naranja, con la nota «Es de alguien de tu familia de Steam. Si salís de la familia, lo perdés.»

#### Scenario: Por suscripción
- **WHEN** el usuario busca Forza Horizon 5, que solo tiene por Game Pass
- **THEN** el veredicto es «Por suscripción», en naranja, con la nota «Lo jugás con Game Pass, pero no es tuyo: si cancelás la suscripción, lo perdés.»

#### Scenario: Ya no lo tiene
- **WHEN** el usuario busca Ori and the Will of the Wisps, cuya única copia de Game Pass está marcada «Ya no lo tengo»
- **THEN** el veredicto es «Ya no lo tenés», con la nota «Lo jugaste con Game Pass. Tu puntaje y tus horas siguen guardados.»

#### Scenario: En la biblioteca sin copias
- **WHEN** el usuario busca Frostpunk, que está en «Quiero jugarlo» sin copias
- **THEN** el veredicto es «No lo tenés», con la nota «Está en tu biblioteca, en «Quiero jugarlo».»
