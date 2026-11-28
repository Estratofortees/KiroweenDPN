# Tecnología

## Stack

- Next.js (App Router) + React + TypeScript en modo estricto.
- SVG escrito a mano para el tablero y el cable.
- Simulación de cuerda propia para el cable, sin librerías de física.
- LiveKit Cloud para voz y presencia:
  - `livekit-client` en el navegador.
  - `livekit-server-sdk` solo en rutas API.
- Vitest para tests unitarios.
- Playwright para tests de arrastre.
- Despliegue en Vercel.

## Reglas

- Sin base de datos. El estado vive en LiveKit y en memoria del cliente.
- Las claves y secretos van solo en variables de entorno del servidor. Nunca en el código, en el repo ni en logs.
- Nada de `NEXT_PUBLIC_` para secretos. El navegador solo recibe tokens de corta duración emitidos por `api/token`.
- Evitar `any`. Validar la entrada en las rutas API.
- No añadir dependencias sin necesidad. En particular, ninguna de física o de animación de cuerda.
- La lógica pura (cuerda, centralita, party) va en `lib/` y se prueba con Vitest, sin depender de React ni del DOM.
