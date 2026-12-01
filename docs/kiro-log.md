# Diario de Kiro

Una entrada por día: qué hizo Kiro, qué spec o hook se usó y qué salió bien o mal.

## Sábado 28
- Plantilla inicial del código generada con Kiro (estructura, tipos, cuerda, mensajes, rutas API).
- aspecto-centralita, tareas 6 a 8: `lib/geometriaCable.ts`, `CableTrenzado`, tarjeta de abonado, motor de sonido (`sonidoMotor`, `sonidoEventos`), `ProveedorSonido` e `InterruptorAmbiente`, con tests de Vitest. Pendientes 9 y 10, que necesitan el Tablero final de tablero-cable.
- tablero-cable cerrada: la propiedad 9 fallaba porque los requisitos 8.2 y 8.3 eran incompatibles (un cordón un 10 % más largo que el tramo cuelga un 19-23 %). Se cambió la cuerda a un modelo de contrapeso (holgura del 1 %, gravedad por tramo, paso de tensión) y se reescribió 8.3. Propiedades 10 a 13 añadidas. Tablero rehecho: lineaActual desde el estado, arrastre con captura del puntero, teclado y eventos.
- aspecto-centralita, tareas 9 y 10: montaje con las piezas visuales en un único SVG de 1280×800, repisa, clavija macho, interruptor de ambiente y sonido en `app/page.tsx`. Tests de Playwright (con el Chrome del equipo) para arrastre, teclado, escala a 1280 y 1920 px y accesibilidad. El anillo de foco sobre el papel daba 1,65:1 y se le añadió un filete de tinta.

## Martes 1 · voz-y-presencia
- **Flujo:** spec design-first escrita en Kiro y ejecutada desde el chat de Kiro, tarea a tarea, en la rama `spec/voz-y-presencia`. El steering `livekit.md` (resultado de la prueba técnica del sábado, plan A) se cargó solo al tocar `lib/party.ts` y las rutas API: de ahí salieron las dos conexiones por abonado, la URL devuelta por `/api/token` y el límite de 4 mensajes `hablando` por segundo.
- **Cambio de contrato aprobado:** `onEnchufar` devuelve `Promise<ResultadoEnchufe>`. El tablero sabe si ha entrado y, si no, la línea «comunica»: el cable vuelve, suena `rebote` y la lámpara da tres destellos.
- **Código:** lógica pura en `lib/` (`token`, `salas`, `presencia`, `hablando`, `sesionVoz`, `resultadoEnchufe`), adaptador `lib/party.ts`, hook `components/useVozPresencia.ts`, rutas `/api/token` (capacidad 4, 409 si está llena) y `/api/tablero` (en paralelo). Pilotos con el color del cable de cada abonado.
- **Tests:** 35 tests nuevos de Vitest (85 en total, 84 pasan) y `e2e/comunica.spec.ts`. Los tests de Playwright usan un doble de la voz (`window.__centralitaPrueba`) para no gastar minutos de LiveKit.
- **Prueba real con LiveKit Cloud** (Chrome con micrófono simulado): dos abonados se oyen, el tercero ve los pilotos con sus colores en 20-85 ms, la lámpara pasa a «hablando», al desenchufar el piloto se apaga en menos de 0,6 s y un quinto abonado en una línea llena recibe «comunica».
- **Lo que salió mal y se arregló:** `listParticipants` da 404 si la sala se está cerrando y `/api/token` respondía 503; ahora una sala inexistente cuenta como vacía. El build fallaba a veces al descargar las fuentes de Google: ahora están en `public/fuentes/` con `next/font/local`.
- **Pendiente para tablero-cable:** la propiedad 10 de la cuerda falla (un tramo se estira hasta un 36 % por la salida y la entrada verticales con solo un 1 % de holgura) y `e2e/escala.spec.ts` no consigue coger el cable mientras vuelve a la repisa. Las dos cosas ya fallaban en `main` antes de esta spec.
- **Sonidos:** provisionales, sintetizados con `scripts/generar-sonidos.cjs`. Los `.mp3` de Freesound los sustituyen en cuanto se añadan.
