# Implementation Plan: Voz y presencia

## Overview

Plan de implementación en TypeScript (Next.js 14, React 18, Vitest, fast-check, Playwright), siguiendo `design.md`. El orden permite probar cada paso: primero el cambio de contrato y la capacidad; después los módulos puros de `lib/` con sus tests; después las rutas API, el adaptador de `livekit-client`, el hook y la página; y al final los cambios mínimos del tablero, la lámpara y los pilotos, la documentación y el registro de Kiro.

Reglas que se aplican a todas las tareas:

- No se añaden dependencias (`livekit-client`, `livekit-server-sdk`, `fast-check`, Vitest y Playwright ya están instalados).
- No se toca `lib/cuerda.ts` ni `lib/muelle.ts`.
- Ningún color hex suelto en los componentes: los colores salen de `styles/tokens.css`.
- Código sencillo y comentado en español, sin `any`, con la lógica pura en `lib/` sin React ni DOM.
- Los secretos de LiveKit solo se leen en el servidor y nunca se registran.

## Tasks

- [ ] 1. Cambio de contrato y capacidad
  - [ ] 1.1 Hacer asíncrono `onEnchufar` en `lib/tipos.ts`
    - Añadir `ResultadoEnchufe` y `MotivoEnchufe` con los comentarios del diseño que explican cada valor.
    - Cambiar `EventosTablero.onEnchufar(lineaId)` para que devuelva `Promise<ResultadoEnchufe>`. No tocar `MensajeCentralita`, `EstadoTablero`, `Abonado` ni `Linea`.
    - En `components/Tablero.tsx`, cambiar `NOOP_EVENTOS.onEnchufar` a `() => Promise.resolve({ ok: true })` y marcar con `void` la llamada actual a `ev.onEnchufar`. Todavía no se cambia el comportamiento del tablero.
    - Adaptar al nuevo tipo las implementaciones de `onEnchufar` que ya existen en `app/page.tsx` y en los tests, para que devuelvan `Promise.resolve({ ok: true })`.
    - _Requirements: 8.1_
  - [ ] 1.2 Poner la capacidad a 4 en `config/lineas.ts`
    - Cambiar `capacidad: 8` por `capacidad: 4` en las 6 líneas y comprobar que la sala de cada línea es `party-1` … `party-6`.
    - Ajustar los tests que dependan de la capacidad 8.
    - _Requirements: 1.1, 1.2_

- [ ] 2. Validación de tokens (`lib/token.ts`)
  - [ ] 2.1 Implementar `lib/token.ts`
    - Implementar `salasPermitidas`, `validarPeticionToken`, `decidirAcceso` y `capacidadDeSala` con los tipos `PeticionToken`, `ResultadoValidacion` y `DecisionAcceso` del diseño.
    - La validación no lanza nunca, recorta el nombre (de 1 a 30 caracteres), comprueba la identity con `/^[\w-]{1,64}$/` y pasa el color a minúsculas.
    - Sin `livekit-server-sdk`.
    - _Requirements: 2.1, 2.2, 2.4, 3.2, 3.3_
  - [ ]* 2.2 Escribir tests unitarios de `lib/token.ts` en `lib/token.test.ts`
    - Cuerpo `null`, tipos erróneos, nombre de 31 caracteres, sala `party-7`, color fuera de la paleta, color en mayúsculas y reconexión de una identity que ya está dentro.
    - _Requirements: 2.1, 2.2, 3.2, 3.3_
  - [ ]* 2.3 Escribir el test de propiedad de las salas permitidas en `lib/token.property.test.ts`
    - **Property 3: la validación del token solo admite salas permitidas**
    - **Validates: Requirements 2.1, 2.2**
  - [ ]* 2.4 Escribir el test de propiedad de los colores de la paleta en `lib/token.property.test.ts`
    - **Property 4: la validación del token solo admite colores de la paleta**
    - **Validates: Requirements 2.1, 2.4**
  - [ ]* 2.5 Escribir el test de propiedad de la capacidad en `lib/token.property.test.ts`
    - **Property 5: nunca se concede plaza por encima de la capacidad**
    - **Validates: Requirements 3.2, 3.3**

- [ ] 3. Gestor de salas (`lib/salas.ts`)
  - [ ] 3.1 Implementar `lib/salas.ts`
    - Implementar `ClienteSalas`, `EMPTY_TIMEOUT_S = 600`, `urlHttp`, `configLiveKit`, `crearClienteSalas` (con `RoomServiceClient` y `urlHttp`) y `asegurarSala`.
    - `asegurarSala` crea la sala con `maxParticipants: linea.capacidad` y `emptyTimeout: EMPTY_TIMEOUT_S` solo si `listRooms` no la devuelve, y lanza si LiveKit falla.
    - `configLiveKit` devuelve `null` si falta alguna variable y registra un aviso sin los valores.
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 2.7, 2.8_
  - [ ]* 3.2 Escribir tests unitarios de `lib/salas.ts` en `lib/salas.test.ts`
    - Con un `ClienteSalas` doble: crea con `maxParticipants: 4` si la sala no existe, no la crea si ya existe, y lanza si LiveKit falla.
    - `urlHttp` con `wss://…livekit.cloud` y con `ws://localhost:7880`.
    - _Requirements: 1.3, 1.4, 1.6_
  - [ ]* 3.3 Escribir el test de propiedad de `urlHttp` en `lib/salas.property.test.ts`
    - **Property 13: `urlHttp` solo cambia el esquema**
    - **Validates: Requirements 1.6, 10.2**

- [ ] 4. Presencia pura (`lib/presencia.ts` y `lib/centralita.ts`)
  - [ ] 4.1 Implementar `lib/presencia.ts`
    - Implementar `Directorio`, `estadoVacio`, `completarAbonados`, `quitarAbonado`, `marcarHablantes`, `EntradaReconciliar`, `reconciliar` y `debeCeder`, siguiendo el pseudocódigo del diseño.
    - `reconciliar` toma mi línea de la sesión, conserva a los abonados con un mensaje de hace menos de `graciaMs` (4000), conserva `hablando` del estado local y deja a cada identity en una sola línea.
    - Reutilizar `aplicarMensaje` de `lib/centralita.ts` sin cambiar su comportamiento.
    - _Requirements: 3.6, 6.2, 6.3, 6.4, 6.5, 6.7, 6.8, 6.9, 7.1_
  - [ ]* 4.2 Escribir tests unitarios de presencia en `lib/presencia.test.ts` y `lib/centralita.test.ts`
    - `lib/centralita.test.ts`: un test por variante de `MensajeCentralita` aplicada con `aplicarMensaje`.
    - `lib/presencia.test.ts`: `completarAbonados`, `quitarAbonado`, `marcarHablantes`, `reconciliar` con una instantánea retrasada para mí y con un mensaje reciente que gana, y `debeCeder` con 5 participantes.
    - _Requirements: 3.6, 6.2, 6.4, 6.5, 6.7, 6.8, 6.9, 7.1_
  - [ ]* 4.3 Escribir el test de propiedad de la unicidad de línea en `lib/centralita.property.test.ts`
    - **Property 1: un abonado está como mucho en una línea**
    - **Validates: Requirements 6.2, 6.3**
  - [ ]* 4.4 Escribir el test de propiedad del último mensaje en `lib/centralita.property.test.ts`
    - **Property 2: el último mensaje manda**
    - **Validates: Requirements 4.7, 4.8, 6.2**
  - [ ]* 4.5 Escribir el test de propiedad de `debeCeder` en `lib/presencia.property.test.ts`
    - **Property 6: solo cede quien sobra**
    - **Validates: Requirements 3.6**
  - [ ]* 4.6 Escribir el test de propiedad de la idempotencia de `reconciliar` en `lib/presencia.property.test.ts`
    - **Property 8: reconciliar es idempotente**
    - **Validates: Requirements 6.6**
  - [ ]* 4.7 Escribir el test de propiedad de la sesión propia en `lib/presencia.property.test.ts`
    - **Property 9: reconciliar respeta la sesión propia y la unicidad**
    - **Validates: Requirements 6.3, 6.7**

- [ ] 5. Limitador de `hablando` (`lib/hablando.ts`)
  - [ ] 5.1 Implementar `lib/hablando.ts`
    - Implementar `Limitador`, `INTERVALO_HABLANDO_MS = 250`, `crearLimitador` y `decidirEnvio` como en el pseudocódigo del diseño.
    - _Requirements: 7.2, 7.3, 7.4_
  - [ ]* 5.2 Escribir el test de propiedad del limitador en `lib/hablando.property.test.ts`
    - **Property 12: el limitador de `hablando` no repite ni satura**
    - **Validates: Requirements 7.3, 7.4**

- [ ] 6. Colores de los pilotos (`lib/estado.ts`)
  - [ ] 6.1 Añadir `coloresDePilotos` a `lib/estado.ts`
    - Devuelve el `colorCable` de los primeros `MAX_PILOTOS` abonados en orden de llegada, `null` para los que no tienen color y `[]` si la línea no está definida. Misma longitud que `pilotosDeLinea`.
    - _Requirements: 6.11, 6.12, 6.13_
  - [ ]* 6.2 Escribir tests unitarios de `coloresDePilotos` en `lib/estado.test.ts`
    - Con 0, 2 y 6 abonados y con un abonado sin color.
    - _Requirements: 6.11, 6.13_
  - [ ]* 6.3 Escribir el test de propiedad de los colores en `lib/estado.property.test.ts`
    - **Property 7: los colores se conservan** (`completarAbonados` y `coloresDePilotos`)
    - **Validates: Requirements 6.4, 6.11, 6.12, 6.13**

- [ ] 7. Cola de la sesión de voz (`lib/sesionVoz.ts`)
  - [ ] 7.1 Implementar `lib/sesionVoz.ts`
    - Implementar `ConexionParty`, `DepsSesion`, `EventoSesion`, `SesionVoz`, `crearSesionVoz` (cola con contador de generación, como en el pseudocódigo) y `motivoDeError`.
    - Declarar aquí las clases `ErrorToken`, `ErrorSalaLlena` y `ErrorMicro`, para que `motivoDeError` siga siendo puro y se pruebe sin `livekit-client`. `lib/party.ts` las importa y las vuelve a exportar (tarea 11.1).
    - `enchufar` siempre resuelve, nunca rechaza. Un intento superado por otro gesto cierra su conexión sin emitir `conectado`.
    - _Requirements: 3.4, 3.7, 4.2, 4.3, 4.4, 4.5, 4.6, 8.2, 8.3, 8.13, 8.14_
  - [ ]* 7.2 Escribir tests unitarios de `lib/sesionVoz.ts` en `lib/sesionVoz.test.ts`
    - Cambio de línea (resuelve `ok: true` después del `desconectado` de la anterior), `enchufar` dos veces en la misma línea, `conectar` que lanza cada tipo de error (resultado con su motivo), `cortada` (evento `cortado`) e intento superado por otro gesto.
    - Un ejemplo de `motivoDeError` por tipo de error.
    - _Requirements: 3.4, 3.7, 4.3, 4.6, 8.2, 8.13, 8.14_
  - [ ]* 7.3 Escribir el test de propiedad de la sala única en `lib/sesionVoz.property.test.ts`
    - **Property 10: una sola sala de party abierta**
    - **Validates: Requirements 4.4, 4.5, 4.6, 8.2**
  - [ ]* 7.4 Escribir el test de propiedad del orden de salida en `lib/sesionVoz.property.test.ts`
    - **Property 11: al cambiar de línea, primero se sale**
    - **Validates: Requirements 4.3**
  - [ ]* 7.5 Escribir el test de propiedad de los motivos en `lib/sesionVoz.property.test.ts`
    - **Property 18: cada error tiene su motivo**
    - **Validates: Requirements 3.4, 3.7, 8.13, 8.14**

- [ ] 8. Reductor del enchufe (`lib/resultadoEnchufe.ts`)
  - [ ] 8.1 Implementar `lib/resultadoEnchufe.ts`
    - Implementar `FaseEnchufe`, `EstadoEnchufe`, `AccionEnchufe`, `EfectoEnchufe`, `ENCHUFE_INICIAL`, `COMUNICA_MS = 1200` y `reducirEnchufe`, siguiendo el pseudocódigo del diseño. Sin React ni DOM.
    - _Requirements: 8.4, 8.5, 8.6, 8.10, 8.12, 8.18_
  - [ ] 8.2 Escribir los tests unitarios de `reducirEnchufe` en `lib/resultadoEnchufe.test.ts`
    - `ok: true`: el cable sigue en la línea, fase `confirmada` y sin efecto.
    - `ok: false` con `"llena"`, `"microfono"` y `"conexion"` (test parametrizado): `linea = null` y efecto `comunica` con esa línea y ese motivo.
    - Intento pendiente: varias acciones `estado` (sin mí y con otros abonados) no sueltan el cable.
    - Resultado viejo: `enchufar(L01)`, `desenchufar` y resultado del intento 1 no cambian nada; `enchufar(L01)`, `enchufar(L02)` y `ok: false` del intento 1 lo dejan pendiente en L02.
    - Corte posterior: `enchufar`, `ok: true`, `estado` conmigo en la línea y `estado` sin mí dan `comunica(L, "conexion")`; un segundo `estado` sin mí no repite el efecto.
    - Arranque sin gestos con un estado que me pone en una línea: se adopta como `confirmada`.
    - _Requirements: 8.4, 8.5, 8.6, 8.10, 8.12, 8.18_
  - [ ]* 8.3 Escribir el test de propiedad del cable pendiente en `lib/resultadoEnchufe.property.test.ts`
    - **Property 14: mientras está pendiente, el cable sigue enchufado**
    - **Validates: Requirements 8.4**
  - [ ]* 8.4 Escribir el test de propiedad de los resultados viejos en `lib/resultadoEnchufe.property.test.ts`
    - **Property 15: un resultado viejo no cambia nada**
    - **Validates: Requirements 8.10**
  - [ ]* 8.5 Escribir el test de propiedad del resultado vigente en `lib/resultadoEnchufe.property.test.ts`
    - **Property 16: el resultado vigente decide el cable**
    - **Validates: Requirements 8.5, 8.6, 8.7, 8.8**
  - [ ]* 8.6 Escribir el test de propiedad del corte posterior en `lib/resultadoEnchufe.property.test.ts`
    - **Property 17: un corte posterior devuelve el cable una sola vez**
    - **Validates: Requirements 8.12**

- [ ] 9. Checkpoint: lógica pura
  - Ejecutar `npx vitest run` y comprobar que pasan todos los tests, también los que ya existían. Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Rutas API
  - [ ] 10.1 Reescribir `app/api/token/route.ts`
    - Seguir el pseudocódigo del diseño: `configLiveKit` (500 si falta configuración), `validarPeticionToken` (400), y para una party `asegurarSala`, `listParticipants` y `decidirAcceso` justo antes de firmar (409 `{ error: "llena" }` sin firmar token). Cualquier fallo de LiveKit responde 503 `{ error: "sin_servicio" }`.
    - Firmar con `AccessToken(key, secret, { identity, name, ttl: "10m", attributes: { colorCable } })`. `centralita` lleva `canPublish: false`; las parties, `canPublish: true`. Las dos llevan `canPublishData`, `canSubscribe`, `roomJoin` y `room: sala`.
    - Responder `{ token, url }`. No devolver ni registrar el secreto.
    - _Requirements: 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.1, 3.2, 3.3_
  - [ ] 10.2 Actualizar `app/api/tablero/route.ts`
    - Usar `configLiveKit` y `crearClienteSalas`, que corrige `ws://` → `http://`.
    - Lanzar las 6 llamadas a `listParticipants` en paralelo con `Promise.all` y leer `colorCable` de `attributes`, con cadena vacía si falta.
    - _Requirements: 1.6, 6.10_
  - [ ]* 10.3 Escribir tests de `POST /api/token` en `app/api/token/route.test.ts`
    - Sustituir `livekit-server-sdk` por dobles con `vi.mock`. Comprobar: 400 con sala `party-7` y con un color fuera de la paleta; 409 sin token firmado cuando ya hay 4; 200 cuando la identity ya está dentro; 503 cuando LiveKit falla; `createRoom` con `maxParticipants: 4` antes de `listParticipants`; y `attributes.colorCable` dentro del token.
    - _Requirements: 1.3, 2.2, 2.4, 2.9, 3.1, 3.2, 3.3_

- [ ] 11. Adaptador del navegador (`lib/party.ts`)
  - [ ] 11.1 Reescribir `lib/party.ts` sobre `livekit-client`
    - Volver a exportar `ErrorToken`, `ErrorSalaLlena` y `ErrorMicro` desde `lib/sesionVoz.ts`.
    - Implementar `pedirToken` (409 → `ErrorToken("llena")`, 400 → `"no_valida"`, otro → `"sin_servicio"`), `conectarCentralita`, `publicar` (fiable), `entrarParty` y `salirParty`, con la `url` que devuelve `/api/token`.
    - Eliminar todo uso de `NEXT_PUBLIC_LIVEKIT_URL`.
    - `entrarParty`: conecta; si LiveKit rechaza por sala llena, lanza `ErrorSalaLlena` (comprobar y dejar comentado el `reason` o el mensaje exacto de `livekit-client` 2.x); si `debeCeder` es `true`, sale y lanza `ErrorSalaLlena`; abre el micrófono (con `NotAllowedError`, `NotFoundError` o `NotReadableError`, cierra la sala y lanza `ErrorMicro`); y llama a `startAudio()`.
    - Audio remoto: en `TrackSubscribed` de audio, `track.attach()` dentro de un `<div data-audio-party hidden>` en `document.body`; en `TrackUnsubscribed`, `detach()` y quitar los elementos; `salirParty` vacía el contenedor y es idempotente.
    - Avisar con `alCortarse` ante un `Disconnected` que no se ha pedido, con `alNecesitarGesto` si `canPlaybackAudio` es `false`, y con `alCambiarHablantes` en `ActiveSpeakersChanged`.
    - _Requirements: 2.10, 3.4, 3.6, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 8.3, 8.11, 8.13, 8.14_

- [ ] 12. Hook de voz y presencia, y página
  - [ ] 12.1 Crear `components/useVozPresencia.ts`
    - Con `datos`, conectar a `centralita` con la misma identity (si falla, reintentar cada 15 s y seguir con el sondeo).
    - Crear la `SesionVoz` con `deps.conectar = (l) => entrarParty(l.sala, datos, manejadores)`. `onEnchufar` devuelve `sesion.enchufar(l)` tal cual; `onDesenchufar` llama a `sesion.desenchufar()`.
    - Ante cada `EventoSesion`: con `conectado`, publicar y aplicar `enchufar` antes de que se resuelva la promesa; con `desconectado` y `cortado`, publicar si `centralita` está abierta y aplicar `desenchufar`. El adaptador llama a `sesion.cortada()` desde `alCortarse`.
    - Aplicar los mensajes recibidos con `aplicarMensaje` y `completarAbonados`, quitar a quien sale de `centralita` con `quitarAbonado`, y apuntar en `recientes` la hora de cada mensaje.
    - Sondear `GET /api/tablero` cada 5 s y aplicar `reconciliar`. No actualizar React si el estado no cambia.
    - Marcar hablantes con `marcarHablantes` y publicar el `hablando` propio con `decidirEnvio`, reintentando el valor pendiente con un temporizador.
    - `desbloquearAudio` llama a `room.startAudio()` en el siguiente `pointerdown` cuando hace falta.
    - Desconectar las dos salas en `beforeunload` y al desmontar.
    - _Requirements: 4.1, 4.2, 4.7, 4.8, 4.9, 5.5, 6.1, 6.2, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.15, 6.16, 7.1, 7.2, 7.3, 7.4, 8.11, 9.2_
  - [ ] 12.2 Conectar el hook en `app/page.tsx`
    - Generar la identity con el formato `ab-` y 8 letras minúsculas o dígitos, solo en memoria.
    - Llamar a `useVozPresencia({ nombre, identity, colorCable })` tras confirmar la tarjeta, pasar `estado` y `eventos` (más `onSonido`) al `Tablero` y `estado` a `ProveedorSonido`, como en el ejemplo de uso del diseño.
    - Llamar a `desbloquearAudio` en el `pointerdown` del tablero.
    - _Requirements: 5.5, 6.1, 9.1, 9.2, 9.3_

- [ ] 13. Tablero, lámpara y pilotos
  - [ ] 13.1 Añadir `--duracion-comunica: 1.2s` a `styles/tokens.css`
    - Junto al resto de duraciones, con un comentario breve.
    - _Requirements: 8.8_
  - [ ] 13.2 Cambiar `components/visual/PilotoAbonado.tsx` para que reciba `tonos`
    - Sustituir `cantidad` por `tonos: (ColorCable | null)[]`. Encendidos = `tonos.length`, como mucho `maximo`.
    - Rellenar el núcleo con `var(--cable-${tono})`, o con el degradado ámbar actual (`--luz-ambar-nucleo` → `--luz-ambar`) si el tono es `null`.
    - Mantener la forma, `RADIO = 3`, `PASO = 11`, el halo, el contorno y la transición de opacidad. Sin hex.
    - _Requirements: 6.11, 6.12, 6.13, 6.14_
  - [ ] 13.3 Añadir el parpadeo de «comunica» a `components/Lampara.tsx`
    - Prop `comunica?: boolean`. Mientras está activa, alterna `lampara/hablando.png` y `lampara/apagada.png` con una animación CSS por pasos (3 destellos en `var(--duracion-comunica)`). No se crean imágenes nuevas.
    - Con `prefers-reduced-motion` (hook `useReducedMotion` existente o media query), `lampara/hablando.png` fija durante el mismo tiempo.
    - Al terminar, vuelve al estado normal de `lamparaDeLinea`.
    - _Requirements: 8.8, 8.9_
  - [ ] 13.4 Pasar colores y «comunica» a través de `components/Clavija.tsx`
    - Sustituir la prop `pilotos: number` por `coloresPilotos: (string | null)[]`, convertidos con `tonoDeColor` de `components/Cable.tsx` (un color `null` o vacío queda en `null`), y pasarlos como `tonos` a `PilotoAbonado`.
    - Añadir la prop `comunica?: boolean` y pasarla a `Lampara`. La clavija sigue siendo operable con puntero y teclado.
    - _Requirements: 6.11, 6.12, 8.8, 8.17_
  - [ ] 13.5 Sustituir el estado `optimista` de `components/Tablero.tsx` por `reducirEnchufe`
    - Guardar `EstadoEnchufe` en un `useRef` y reflejarlo en un `useState`. `lineaActual = enchufe.linea`.
    - Al enchufar (arrastre o Enter): despachar `enchufar`, guardar el `intento`, llamar a `ev.onEnchufar(linea)` y despachar `resultado` al resolverse. Un rechazo de la promesa cuenta como `{ ok: false, motivo: "conexion" }`. Si el componente se ha desmontado, se ignora.
    - Al desenchufar (soltar lejos, Escape o cambio de línea): despachar `desenchufar`. Con cada `estado` nuevo: despachar `estado` con `lineaDeAbonado(estado, abonadoId)`.
    - Con el efecto `comunica`: si no hay arrastre, `iniciarVuelta(finDelCable(...), false)` y `ev.onSonido("rebote")` una vez; si hay arrastre, solo `rebote` y el parpadeo, sin cortar el arrastre. Guardar `{ linea, hasta: ahora + COMUNICA_MS }` y pasar `comunica` a la `Clavija` de esa línea.
    - El rechazo local de `manejarSuelta` (línea llena según el estado) usa el mismo parpadeo.
    - Pasar `coloresDePilotos(...)` a cada `Clavija`. El `aria-live` existente dice «La línea comunica» durante el parpadeo, sin texto en la repisa.
    - No tocar `lib/cuerda.ts` ni `lib/muelle.ts`.
    - _Requirements: 3.5, 8.4, 8.5, 8.6, 8.7, 8.8, 8.10, 8.12, 8.15, 8.16, 8.17_
  - [ ] 13.6 Escribir el test de Playwright de «comunica» en `e2e/comunica.spec.ts`
    - Inyectar un `onEnchufar` doble del mismo modo que los tests de `e2e/tablero.spec.ts`, que resuelva `{ ok: false, motivo: "llena" }` tras 300 ms. Durante la espera el cable sigue en la clavija. Después vuelve a la repisa, suena `rebote` una vez y la lámpara lleva la clase de «comunica».
    - Segundo caso: un `onEnchufar` que no se resuelve hasta después de un `estado` nuevo. Comprobar que el cable no salta.
    - _Requirements: 8.4, 8.6, 8.7, 8.8, 8.15_

- [ ] 14. Checkpoint: integración
  - Ejecutar `npx vitest run`, `npm run build` y `npm run test:e2e`, y comprobar que no hay errores de tipos ni de compilación. Ensure all tests pass, ask the user if questions arise.

- [ ] 15. Documentación y registro
  - [ ] 15.1 Actualizar `README.md` y `.env.example`
    - `.env.example`: `LIVEKIT_URL`, `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET` sin valores reales y sin `NEXT_PUBLIC_LIVEKIT_URL`.
    - README: copiar `.env.example` a `.env.local` y rellenarlo con LiveKit Cloud (`wss://…`); arrancar con `livekit-server --dev` (`ws://localhost:7880`, `devkey`, `secret`); los comandos `npm run dev`, `npm test` y `npm run build`.
    - README: el escenario de aceptación con dos o más navegadores y auriculares en el mismo ordenador. Dos se oyen en la misma party; un tercero ve 2 pilotos con sus colores; al desenchufar, el piloto se apaga en menos de 5 s; un quinto recibe «comunica» en una party llena.
    - _Requirements: 2.10, 10.1, 10.2, 10.3, 10.4, 10.5_
  - [ ] 15.2 Añadir una entrada a `docs/kiro-log.md`
    - Explicar cómo se usó Kiro en esta spec: el flujo design-first, el cambio de contrato aprobado, las propiedades de fast-check y el steering `livekit.md`.
    - _Requirements: 10.6_

- [ ] 16. Checkpoint final
  - Ejecutar `npx vitest run` y `npm run build`. Buscar en el código `NEXT_PUBLIC_LIVEKIT_URL`, `figma.com/api` y `localhost:3845` (0 resultados) y colores hex sueltos en `components/`. Comprobar con `git diff` que `lib/cuerda.ts`, `lib/muelle.ts` y `package.json` no han cambiado. Ensure all tests pass, ask the user if questions arise.

## Notes

- Las tareas marcadas con `*` son opcionales y se pueden saltar para llegar antes a la demo. La tarea 8.2 (tests unitarios de `reducirEnchufe`) y la 13.6 (Playwright) son obligatorias.
- Cada tarea cita los criterios de aceptación de `requirements.md` que cubre.
- Las clases de error se declaran en `lib/sesionVoz.ts` y `lib/party.ts` las vuelve a exportar. Así `motivoDeError` y la cola se prueban con Vitest sin cargar `livekit-client`. La interfaz pública de `lib/party.ts` no cambia respecto al diseño.
- La prueba manual de aceptación con LiveKit Cloud (dos, tres y cinco navegadores con auriculares) no es una tarea de código. El procedimiento queda en el README (tarea 15.1) y hay que hacerla a mano antes de la demo.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1", "5.1", "6.1", "7.1", "8.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.2", "3.3", "4.2", "4.3", "4.5", "5.2", "6.2", "6.3", "7.2", "7.3", "8.2", "8.3"] },
    { "id": 3, "tasks": ["2.4", "4.4", "4.6", "7.4", "8.4"] },
    { "id": 4, "tasks": ["2.5", "4.7", "7.5", "8.5"] },
    { "id": 5, "tasks": ["8.6"] },
    { "id": 6, "tasks": ["9"] },
    { "id": 7, "tasks": ["10.1", "10.2", "11.1", "13.1", "13.2", "13.3"] },
    { "id": 8, "tasks": ["10.3", "12.1", "13.4"] },
    { "id": 9, "tasks": ["12.2", "13.5"] },
    { "id": 10, "tasks": ["13.6"] },
    { "id": 11, "tasks": ["14"] },
    { "id": 12, "tasks": ["15.1", "15.2"] },
    { "id": 13, "tasks": ["16"] }
  ]
}
```
