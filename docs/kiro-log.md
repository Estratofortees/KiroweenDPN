# Diario de Kiro

Una entrada por día: qué hizo Kiro, qué spec o hook se usó y qué salió bien o mal.

## Sábado 28
- Plantilla inicial del código generada con Kiro (estructura, tipos, cuerda, mensajes, rutas API).
- aspecto-centralita, tareas 6 a 8: `lib/geometriaCable.ts`, `CableTrenzado`, tarjeta de abonado, motor de sonido (`sonidoMotor`, `sonidoEventos`), `ProveedorSonido` e `InterruptorAmbiente`, con tests de Vitest. Pendientes 9 y 10, que necesitan el Tablero final de tablero-cable.
- tablero-cable cerrada: la propiedad 9 fallaba porque los requisitos 8.2 y 8.3 eran incompatibles (un cordón un 10 % más largo que el tramo cuelga un 19-23 %). Se cambió la cuerda a un modelo de contrapeso (holgura del 1 %, gravedad por tramo, paso de tensión) y se reescribió 8.3. Propiedades 10 a 13 añadidas. Tablero rehecho: lineaActual desde el estado, arrastre con captura del puntero, teclado y eventos.
- aspecto-centralita, tareas 9 y 10: montaje con las piezas visuales en un único SVG de 1280×800, repisa, clavija macho, interruptor de ambiente y sonido en `app/page.tsx`. Tests de Playwright (con el Chrome del equipo) para arrastre, teclado, escala a 1280 y 1920 px y accesibilidad. El anillo de foco sobre el papel daba 1,65:1 y se le añadió un filete de tinta.
