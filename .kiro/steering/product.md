# Producto: Centralita

Aplicación web de salas de voz cuya única interfaz es una centralita telefónica manual de los años 20. Es un homenaje a las operadoras de Telefónica en la Gran Vía de Madrid.

## Concepto

- Cada sala se llama **party** y está representada por una **clavija** del tablero.
- Para entrar en una party, el usuario arrastra su **cable** hasta una clavija (enchufar).
- Para salir, desenchufa el cable.
- Cada clavija tiene una **lámpara**:
  - apagada: la party está vacía.
  - encendida: hay gente.
  - parpadeando: alguien está hablando.
- Un cable por persona: solo se puede estar en una party a la vez.
- Sin cuentas ni registro: el usuario elige un nombre válido solo para la sesión.

## Contexto

- Hackathon Kiroween 2026, categoría **Resurrection** (resucitar tecnología obsoleta con la tecnología de hoy).
- La demo será con 2 a 5 personas a la vez.

## Principios

- La interfaz es el tablero. No añadir menús, listas de salas ni botones que lo sustituyan.
- El estado se lee siempre en las lámparas y los cables, no en texto.
- Estética y sonido de época, sin perder claridad de uso.
