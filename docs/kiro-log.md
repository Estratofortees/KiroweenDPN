# Diario de Kiro

Una entrada por día: qué hizo Kiro, qué spec o hook se usó y qué salió bien o mal.

## Sábado 28
- Plantilla inicial del código generada con Kiro (estructura, tipos, cuerda, mensajes, rutas API).
- aspecto-centralita, tareas 6 a 8: `lib/geometriaCable.ts`, `CableTrenzado`, tarjeta de abonado, motor de sonido (`sonidoMotor`, `sonidoEventos`), `ProveedorSonido` e `InterruptorAmbiente`, con tests de Vitest. Pendientes 9 y 10, que necesitan el Tablero final de tablero-cable.
- tablero-cable cerrada: la propiedad 9 fallaba porque los requisitos 8.2 y 8.3 eran incompatibles (un cordón un 10 % más largo que el tramo cuelga un 19-23 %). Se cambió la cuerda a un modelo de contrapeso (holgura del 1 %, gravedad por tramo, paso de tensión) y se reescribió 8.3. Propiedades 10 a 13 añadidas. Tablero rehecho: lineaActual desde el estado, arrastre con captura del puntero, teclado y eventos.
- aspecto-centralita, tareas 9 y 10: montaje con las piezas visuales en un único SVG de 1280×800, repisa, clavija macho, interruptor de ambiente y sonido en `app/page.tsx`. Tests de Playwright (con el Chrome del equipo) para arrastre, teclado, escala a 1280 y 1920 px y accesibilidad. El anillo de foco sobre el papel daba 1,65:1 y se le añadió un filete de tinta.

## Lunes 30 y martes 1 por la mañana · aspecto-centralita y tablero-cable
- **Steering nuevo:** `figma-a-codigo.md`, con las reglas para pasar el diseño de Figma al código: escenario fijo de 1280×800, imágenes solo locales en `public/figma/`, coordenadas de cada pieza y tipografías. Con él, Kiro sustituyó el tablero dibujado a mano por las piezas exportadas de Figma.
- **Pasada visual:** reloj, contadores de parties y abonados, selector de color del cable, ocupación de cada línea y repisa con la tarjeta de abonado. Fondos de las pantallas en `public/figma/fondos/`.
- **Arrastre a cualquier tamaño:** `lib/punteroAEscenario` pasa el puntero a coordenadas del escenario. `e2e/escala.spec.ts` comprueba el encaje a 1024, 1280, 1440, 1920 y 2560 px de ancho.
- **Muelle:** `lib/muelle.ts` hace que la clavija vuelva a la repisa con un muelle y que se pueda coger al vuelo, con sus tests.


- **Flujo:** spec design-first escrita en Kiro y ejecutada desde el chat de Kiro, tarea a tarea, en la rama `spec/voz-y-presencia`. El steering `livekit.md` (resultado de la prueba técnica del sábado, plan A) se cargó solo al tocar `lib/party.ts` y las rutas API: de ahí salieron las dos conexiones por abonado, la URL devuelta por `/api/token` y el límite de 4 mensajes `hablando` por segundo.
- **Cambio de contrato aprobado:** `onEnchufar` devuelve `Promise<ResultadoEnchufe>`. El tablero sabe si ha entrado y, si no, la línea «comunica»: el cable vuelve, suena `rebote` y la lámpara da tres destellos.
- **Código:** lógica pura en `lib/` (`token`, `salas`, `presencia`, `hablando`, `sesionVoz`, `resultadoEnchufe`), adaptador `lib/party.ts`, hook `components/useVozPresencia.ts`, rutas `/api/token` (capacidad 4, 409 si está llena) y `/api/tablero` (en paralelo). Pilotos con el color del cable de cada abonado.
- **Tests:** 35 tests nuevos de Vitest (85 en total, 84 pasan) y `e2e/comunica.spec.ts`. Los tests de Playwright usan un doble de la voz (`window.__centralitaPrueba`) para no gastar minutos de LiveKit.
- **Prueba real con LiveKit Cloud** (Chrome con micrófono simulado): dos abonados se oyen, el tercero ve los pilotos con sus colores en 20-85 ms, la lámpara pasa a «hablando», al desenchufar el piloto se apaga en menos de 0,6 s y un quinto abonado en una línea llena recibe «comunica».
- **Lo que salió mal y se arregló:** `listParticipants` da 404 si la sala se está cerrando y `/api/token` respondía 503; ahora una sala inexistente cuenta como vacía. El build fallaba a veces al descargar las fuentes de Google: ahora están en `public/fuentes/` con `next/font/local`.
- **Pendiente para tablero-cable:** la propiedad 10 de la cuerda falla (un tramo se estira hasta un 36 % por la salida y la entrada verticales con solo un 1 % de holgura) y `e2e/escala.spec.ts` no consigue coger el cable mientras vuelve a la repisa. Las dos cosas ya fallaban en `main` antes de esta spec.
- **Sonidos:** provisionales, sintetizados con `scripts/generar-sonidos.cjs`. Los `.mp3` de Freesound los sustituyen en cuanto se añadan.

## Miércoles 2 · MVP en main
- La rama `spec/voz-y-presencia` se fusionó en `main` con un commit de merge, después de quitar un log temporal que se había colado. Sin conflictos.
- Kiro bloqueó por su cuenta dos acciones arriesgadas: un `git stash` que escondía todo el trabajo sin guardar y un `push` al repositorio compartido. La comparación con `main` se hizo en una copia aparte (`git worktree`) y el `push` lo hizo el usuario.
- Los compañeros traen el MVP con `git pull` en `main`. Cada uno usa su propio `.env.local`, que no se sube al repo.

## Jueves 3 · pulido, inglés y despliegue
- **Cuerda arreglada:** el cordón ya no se estira por encima de su largo de reposo. Pasa la propiedad 10, que fallaba desde el lunes: los 13 ficheros de Vitest pasan.
- **Ahorro de minutos de LiveKit:** `lib/inactividad.ts` desenchufa solo a quien se queda solo en una party o sin hablar ni tocar el tablero durante un rato, porque LiveKit Cloud cuenta cada minuto conectado.
- **Velocidad:** `components/precargaTablero.ts` descarga las imágenes del tablero mientras el abonado escribe su nombre, y `scripts/medir-entrada.mjs` mide cuánto tarda en verse la centralita con una red normal. Las imágenes pasaron a `.webp`.
- **Primer enchufe:** `lib/primerEnchufe.ts` hace que la clavija de la repisa brille con la ayuda solo hasta el primer enchufe de la sesión.
- **Número de abonado:** `lib/numeroAbonado.ts` asigna el «Nº» de cada abonado sin repetirlo entre los conectados. `FichaAbonados` enseña quién está en cada línea, y el propio abonado aparece como «Tú».
- **Interfaz en inglés** para el jurado: textos del tablero, de la repisa, del selector de color y el README.
- **Fondo de la sala:** imagen de una sala de operadoras de 1929 generada con ChatGPT, detrás del tablero (`public/figma/fondos/tablero-sala.png`). Se le añadió un velo oscuro (`--velo-fondo-sala`) porque era más clara que el negro anterior y restaba contraste a los textos de arriba.
- **Sonido de enchufar definitivo:** `public/sonidos/enchufarv2.wav`. Se borró el `enchufar.wav` provisional y el script de sonidos ya no lo genera.
- **Despliegue:** la app está publicada en https://kiroween-centralita-dpn.vercel.app/ y el README tiene los créditos de fuentes, sonidos e imágenes.
- **MCP de Playwright:** se añadió `.kiro/settings/mcp.json` con `@playwright/mcp` 0.0.86, el Chrome del equipo, un perfil aislado y permiso de micrófono. Desde el chat, Kiro abrió la web de Vercel, escribió «Jurado» en la tarjeta, arrastró el cable a la clavija 01 con el ratón y comprobó que entraba de verdad en la sala de LiveKit: «Conectado a Tertulia del café», 1 piloto encendido, «1 active party» y la lámpara encendida. Después desenchufó con Escape y cerró el navegador. Las capturas están en `docs/capturas/mcp/`.
- **Icono de la pestaña:** `app/icon.svg`, una lámpara encendida con aro de latón. El build pasaba, pero al cargarlo con el MCP de Playwright sobre Vercel salía roto: el comentario del SVG tenía `--` (nombres de variables CSS) y un comentario XML no admite dos guiones seguidos. Se reescribió el comentario y el icono carga.
- **Segundo hook, `tests-al-guardar`:** al guardar un `.ts` de `lib/` o `config/`, Kiro ejecuta Vitest y corrige lo que falle. Es un hook de tipo agente porque uno de tipo comando no puede devolverle a Kiro la salida de los tests al guardar. Se limita a la lógica pura para no lanzar los tests en cada retoque visual.
- **Consola limpia:** el motor de sonido pedía primero un `.mp3` que no existe y daba cuatro 404 en la consola al entrar. Ahora pide un único archivo por sonido.
- **Lo que salió mal con el MCP:** la primera vez Kiro escribió en la tarjeta con una referencia caducada de la página y solo entró una «v» como nombre; recargó, pidió una captura nueva del árbol de accesibilidad y volvió a escribir. En la consola solo salen 404 esperados: el motor de sonido busca primero los `.mp3` de Freesound y luego usa los `.wav`. Falta un `favicon.ico`.
