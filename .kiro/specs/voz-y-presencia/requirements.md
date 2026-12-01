# Requirements Document

## Introduction

Esta spec conecta las salas de voz de Centralita con LiveKit. Es la segunda de las tres specs que comparten el contrato de `lib/tipos.ts` (`tablero-y-cable`, `voz-y-presencia`, `aspecto-centralita`). Los requisitos se derivan de `design.md`.

Dentro del alcance: las 6 salas de LiveKit (`party-1` … `party-6`) con un máximo de 4 abonados, creadas o comprobadas por `/api/token` justo antes de firmar cada token; el endpoint de tokens; entrar y salir de una sala al enchufar y desenchufar; el audio de los demás; la presencia en tiempo real de todas las líneas con el color del cable de cada abonado en los pilotos; el rechazo cuando la línea está llena; el resultado del enchufe y la señal de «comunica» (cable de vuelta, tono y parpadeo de la lámpara) ante errores de capacidad, de micrófono o de conexión; y la documentación para ejecutar en local con LiveKit Cloud o con `livekit-server --dev`.

Fuera del alcance: la física del cable (`lib/cuerda.ts`, `lib/muelle.ts`), el diseño visual salvo el color de los pilotos y el parpadeo de «comunica», la llave de micrófono (silenciar) y la creación de líneas nuevas (`nueva_linea`). No se usa `instrumentation.ts` ni se toca `next.config.mjs`.

El contrato de `lib/tipos.ts` cambia en un solo punto, aprobado por el usuario (dueño de las tres specs): `onEnchufar` devuelve `Promise<ResultadoEnchufe>`. `MensajeCentralita`, `EstadoTablero`, `Abonado` y `Linea` no cambian. Los cambios en `components/Tablero.tsx`, `components/Clavija.tsx`, `components/Lampara.tsx`, `components/visual/PilotoAbonado.tsx`, `lib/estado.ts`, `styles/tokens.css` y `config/lineas.ts` están acordados con el usuario.

## Glossary

- **Party**: sala de voz de LiveKit asociada a una Linea. Nombres fijos `party-1` … `party-6`.
- **Linea**: entrada de `config/lineas.ts` con id, nombre, sala y capacidad.
- **Sala_Centralita**: sala de LiveKit `centralita`, solo de datos, en la que todos los abonados publican y reciben `MensajeCentralita`.
- **Abonado**: persona usando la aplicación, identificada por una `identity` de sesión con formato `ab-` y 8 caracteres.
- **Usuario**: el Abonado que usa este navegador.
- **Color_Cable**: color elegido en la tarjeta de abonado, uno de `COLORES_CABLE`.
- **Capacidad**: número máximo de Abonados en una Party: 4.
- **Servicio_Token**: la ruta `POST /api/token`.
- **Servicio_Tablero**: la ruta `GET /api/tablero`.
- **Gestor_Salas**: el módulo de servidor `lib/salas.ts` (`asegurarSala`, `urlHttp`, `configLiveKit`, `crearClienteSalas`).
- **Sesion_Voz**: el módulo `lib/sesionVoz.ts` junto con el adaptador `lib/party.ts`, que ordenan las entradas y salidas de Party y traducen los errores a un motivo.
- **Presencia**: el hook `components/useVozPresencia.ts` junto con `lib/presencia.ts` y `lib/centralita.ts`, que mantienen el `EstadoTablero`.
- **Tablero**: el componente `components/Tablero.tsx`.
- **Reductor_Enchufe**: el módulo puro `lib/resultadoEnchufe.ts` (`reducirEnchufe`), que decide qué hace el Tablero con el cable propio ante un gesto, un resultado o un `EstadoTablero` nuevo.
- **ResultadoEnchufe**: tipo de `lib/tipos.ts`: `{ ok: true }` o `{ ok: false; motivo: "llena" | "microfono" | "conexion" }`.
- **Intento**: cada gesto de enchufar del Usuario. Un resultado de un Intento anterior al vigente es un resultado viejo.
- **Comunica**: respuesta del Tablero a un enchufe fallido o a un corte: el cable vuelve a la Repisa con el muelle, suena `rebote` y la Lampara de la Linea parpadea durante 1,2 segundos.
- **Lampara**: el componente `components/Lampara.tsx` de cada Linea.
- **Piloto**: indicador bajo la Lampara de una Linea, uno por Abonado dentro, hasta 4 (`components/visual/PilotoAbonado.tsx`).
- **Repisa**: zona inferior del Tablero donde descansa el cable.
- **Instantanea**: el `EstadoTablero` que devuelve el Servicio_Tablero.

## Requirements

### Requirement 1: Salas fijas con capacidad

**User Story:** Como organizador de la demo, quiero que las 6 parties tengan siempre un máximo de 4 personas, para que el tablero y LiveKit coincidan.

#### Acceptance Criteria

1. THE Gestor_Salas SHALL associate each Linea of `config/lineas.ts` with the Party named `party-N`, where N goes from 1 to 6.
2. THE file `config/lineas.ts` SHALL declare a Capacidad of 4 for every Linea.
3. WHEN the Servicio_Token receives a valid request for a Party that does not exist in LiveKit, THE Gestor_Salas SHALL create the Party with `maxParticipants` equal to the Capacidad and an `emptyTimeout` of 600 seconds before the participants are counted and the token is signed.
4. WHEN the Servicio_Token receives a valid request for a Party that already exists in LiveKit, THE Gestor_Salas SHALL keep the existing Party without creating it again.
5. THE Gestor_Salas SHALL create or check Parties only while serving a request of the Servicio_Token.
6. WHEN the Gestor_Salas builds the LiveKit server client, THE Gestor_Salas SHALL convert a `wss://` URL into `https://` and a `ws://` URL into `http://`, and SHALL keep any other URL unchanged.

### Requirement 2: Emisión de tokens

**User Story:** Como abonado, quiero recibir un acceso válido solo para la sala que he elegido, para entrar sin que el secreto de LiveKit salga del servidor.

#### Acceptance Criteria

1. WHEN the Servicio_Token receives a request with `sala`, `nombre`, `identity` and `colorCable`, THE Servicio_Token SHALL validate that `sala` is `centralita` or one of the 6 Party names, that `nombre` has 1 to 30 characters after trimming, that `identity` matches `^[\w-]{1,64}$` and that `colorCable` belongs to `COLORES_CABLE` ignoring case.
2. IF any field of the request is missing or invalid, THEN THE Servicio_Token SHALL respond with status 400 and SHALL NOT sign a token.
3. WHEN the request is valid and access is granted, THE Servicio_Token SHALL respond with status 200, a token for that single room with a lifetime of 10 minutes, and the LiveKit URL.
4. THE Servicio_Token SHALL store the Color_Cable, in lower case, in the `colorCable` attribute of the participant inside the token, and the trimmed `nombre` as the participant name.
5. WHEN the requested room is `centralita`, THE Servicio_Token SHALL grant data publishing and SHALL NOT grant audio publishing.
6. WHEN the requested room is a Party, THE Servicio_Token SHALL grant audio publishing and data publishing.
7. THE Servicio_Token SHALL read `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` only on the server and SHALL NOT include them in any response or log.
8. IF the LiveKit environment variables are missing, THEN THE Servicio_Token SHALL respond with status 500 without details of the configuration and SHALL log a warning without the values of the variables.
9. IF LiveKit does not respond while the Gestor_Salas creates or checks the Party or while the participants are counted, THEN THE Servicio_Token SHALL respond with status 503 and the error `sin_servicio`.
10. THE browser code SHALL obtain the LiveKit URL from the Servicio_Token response and SHALL NOT use `NEXT_PUBLIC_LIVEKIT_URL` or any other `NEXT_PUBLIC_` variable for LiveKit.

### Requirement 3: Control de capacidad

**User Story:** Como abonado, quiero que una party llena no me deje entrar, para que nunca haya más de 4 personas en una sala.

#### Acceptance Criteria

1. WHEN the Servicio_Token receives a valid request for a Party, THE Servicio_Token SHALL count the Abonados inside the Party after the Gestor_Salas has created or checked the Party and immediately before signing the token.
2. IF the Party already holds a number of distinct Abonados equal to the Capacidad and the requesting `identity` is not among them, THEN THE Servicio_Token SHALL respond with status 409 and the error `llena` and SHALL NOT sign a token.
3. WHEN the requesting `identity` is already inside the Party, THE Servicio_Token SHALL grant the token without counting that `identity` as a new Abonado.
4. IF LiveKit rejects the Party connection because the Party has reached `maxParticipants`, THEN THE Sesion_Voz SHALL resolve the plug attempt with `{ ok: false, motivo: "llena" }`.
5. WHEN the Usuario drops the cable on a Linea that the current `EstadoTablero` shows as full, THE Tablero SHALL reject the plug without requesting a token and SHALL show the Comunica on that Linea.
6. WHEN the Usuario has connected to a Party and the Party holds more Abonados than the Capacidad, THE Sesion_Voz SHALL disconnect the Usuario and resolve `{ ok: false, motivo: "llena" }` if the Usuario is not among the first Abonados, up to the Capacidad, ordered by join time and then by `identity`.
7. WHEN the Servicio_Token responds with status 409, THE Sesion_Voz SHALL resolve the plug attempt with `{ ok: false, motivo: "llena" }`.

### Requirement 4: Enchufar y desenchufar

**User Story:** Como abonado, quiero entrar en una party al enchufar mi cable y salir al desenchufarlo, para hablar con quien esté dentro.

#### Acceptance Criteria

1. WHEN the Tablero calls `onEnchufar` for a Linea, THE Sesion_Voz SHALL request a token for the Party of that Linea, connect to the Party with the URL of the token response and enable the microphone of the Usuario.
2. WHEN the Tablero calls `onDesenchufar`, THE Sesion_Voz SHALL disconnect the Usuario from the current Party.
3. WHEN the Usuario plugs into a Linea while connected to another Party, THE Sesion_Voz SHALL disconnect from the previous Party before connecting to the new one.
4. THE Sesion_Voz SHALL keep at most one Party connection open at any time.
5. WHEN several plug and unplug gestures arrive before the previous one has finished, THE Sesion_Voz SHALL process them in order and SHALL leave the Usuario in the state requested by the last gesture.
6. WHEN a Party connection finishes after a newer gesture has been received, THE Sesion_Voz SHALL close that connection without announcing it in the Sala_Centralita.
7. WHEN the Sesion_Voz connects the Usuario to a Party, THE Presencia SHALL publish an `enchufar` message in the Sala_Centralita and SHALL apply the same message to the local `EstadoTablero` before the `onEnchufar` promise resolves.
8. WHEN the Sesion_Voz disconnects the Usuario from a Party, THE Presencia SHALL publish a `desenchufar` message in the Sala_Centralita and SHALL apply the same message to the local `EstadoTablero`.
9. WHEN the page is closed or the Tablero is unmounted, THE Presencia SHALL disconnect from the Party and from the Sala_Centralita.

### Requirement 5: Audio

**User Story:** Como abonado, quiero oír a los demás abonados de mi party, para poder conversar.

#### Acceptance Criteria

1. WHEN an audio track of a remote Abonado is subscribed in the current Party, THE Sesion_Voz SHALL play the track through an audio element attached to the page.
2. WHEN a remote audio track is unsubscribed, THE Sesion_Voz SHALL detach and remove the audio element of that track.
3. WHEN the Usuario leaves a Party, THE Sesion_Voz SHALL remove every audio element of that Party.
4. WHEN the Usuario connects to a Party, THE Sesion_Voz SHALL start audio playback.
5. IF the browser blocks audio playback, THEN THE Presencia SHALL start audio playback on the next pointer gesture of the Usuario on the Tablero.

### Requirement 6: Presencia en todas las líneas

**User Story:** Como abonado, quiero ver en los pilotos de cada línea cuántas personas hay y de qué color es su cable, también en las líneas donde no estoy, para decidir dónde enchufar.

#### Acceptance Criteria

1. WHEN the Usuario confirms the subscriber card, THE Presencia SHALL connect to the Sala_Centralita with the same `identity` used for the Parties.
2. WHEN a message `enchufar`, `desenchufar` or `hablando` arrives from the Sala_Centralita, THE Presencia SHALL apply the message to the `EstadoTablero` with `aplicarMensaje`.
3. THE Presencia SHALL keep every Abonado in at most one Linea of the `EstadoTablero`.
4. WHEN an Abonado of the `EstadoTablero` has an empty or default name or Color_Cable, THE Presencia SHALL fill that name and Color_Cable from the participant name and the `colorCable` attribute in the Sala_Centralita, and SHALL keep a Color_Cable that is already valid.
5. WHEN an Abonado leaves the Sala_Centralita, THE Presencia SHALL remove that Abonado from every Linea.
6. WHILE the Tablero is displayed, THE Presencia SHALL request the Instantanea from the Servicio_Tablero every 5 seconds and SHALL reconcile the Instantanea with the local `EstadoTablero`.
7. WHEN reconciling, THE Presencia SHALL take the Linea of the Usuario from the Sesion_Voz and not from the Instantanea.
8. WHEN reconciling, THE Presencia SHALL keep the local Linea of any other Abonado whose last message was applied less than 4 seconds before, and SHALL take the Linea of every other Abonado from the Instantanea.
9. WHEN reconciling, THE Presencia SHALL keep the speaking state from the local `EstadoTablero`.
10. THE Servicio_Tablero SHALL return, for each Linea, the Abonados inside its Party with their name and the `colorCable` attribute, using an empty string when the attribute is missing.
11. THE Tablero SHALL light one Piloto per Abonado in a Linea, up to 4, in the order in which the Abonados joined the Linea.
12. THE PilotoAbonado component SHALL receive the list of Color_Cable values of the lit Pilotos, in join order, instead of a count, and SHALL fill each Piloto with the CSS token of that Color_Cable (`--cable-granate`, `--cable-verde`, `--cable-azul` or `--cable-mostaza`).
13. IF an Abonado has no Color_Cable, THEN THE PilotoAbonado component SHALL fill that Piloto with the current amber gradient (`--luz-ambar-nucleo` to `--luz-ambar`).
14. THE PilotoAbonado component SHALL keep the current shape, size, halo, outline and opacity transition of every Piloto, and SHALL change only the fill colour.
15. WHEN an Abonado unplugs from a Linea, THE Presencia of every other connected Abonado SHALL turn off that Piloto within 5 seconds.
16. IF the connection to the Sala_Centralita fails, THEN THE Presencia SHALL keep updating the `EstadoTablero` from the Instantanea, SHALL retry the connection every 15 seconds, and SHALL let the Usuario plug and talk.

### Requirement 7: Quién habla

**User Story:** Como abonado, quiero que la lámpara de una línea parpadee cuando alguien habla, para saber dónde hay conversación.

#### Acceptance Criteria

1. WHEN the set of active speakers of the current Party changes, THE Presencia SHALL mark as speaking in the local `EstadoTablero` exactly the Abonados of that Linea in the set.
2. WHEN the speaking state of the Usuario changes, THE Presencia SHALL publish a `hablando` message in the Sala_Centralita.
3. THE Presencia SHALL NOT publish two consecutive `hablando` messages with the same value.
4. THE Presencia SHALL leave at least 250 milliseconds between two `hablando` messages of the Usuario and SHALL send the latest pending value once that interval has passed.

### Requirement 8: Resultado del enchufe y «comunica»

**User Story:** Como abonado, quiero que una línea llena, un fallo de micrófono o de red me devuelvan el cable con el tono de comunica y un parpadeo de la lámpara, para entender que no he entrado y poder volver a intentarlo.

#### Acceptance Criteria

1. THE file `lib/tipos.ts` SHALL declare `EventosTablero.onEnchufar(lineaId)` as returning `Promise<ResultadoEnchufe>`, with `ResultadoEnchufe` equal to `{ ok: true } | { ok: false; motivo: "llena" | "microfono" | "conexion" }`, and SHALL document the meaning of each value with comments.
2. THE Sesion_Voz SHALL resolve the `onEnchufar` promise of each Intento exactly once and SHALL NOT reject the promise.
3. THE Sesion_Voz SHALL resolve `{ ok: true }` only when the Party is connected and the microphone of the Usuario is enabled.
4. WHILE the `onEnchufar` promise of the current Intento is pending, THE Tablero SHALL keep the cable plugged in that Linea, including when a new `EstadoTablero` arrives.
5. WHEN the current Intento resolves `{ ok: true }`, THE Tablero SHALL keep the cable plugged in that Linea.
6. WHEN the current Intento resolves `{ ok: false }`, THE Tablero SHALL return the cable to the Repisa with the same spring animation as the rejection of `suelta.ts`, without changes to `lib/cuerda.ts` or `lib/muelle.ts`.
7. WHEN the current Intento resolves `{ ok: false }`, THE Tablero SHALL play the `rebote` sound once.
8. WHEN the current Intento resolves `{ ok: false }`, THE Lampara of that Linea SHALL blink for 1.2 seconds by alternating the existing images `lampara/hablando.png` and `lampara/apagada.png`, and SHALL then return to the normal state of the Linea.
9. WHERE the browser reports `prefers-reduced-motion`, THE Lampara SHALL show `lampara/hablando.png` without blinking for the 1.2 seconds of the Comunica.
10. IF a result arrives for an Intento that is not the current one, THEN THE Tablero SHALL ignore that result without returning the cable, playing a sound or blinking a Lampara.
11. IF the Party connection drops without the Usuario unplugging, THEN THE Presencia SHALL publish a `desenchufar` message in the Sala_Centralita, when the Sala_Centralita is open, and SHALL apply the same message to the local `EstadoTablero`.
12. WHEN the Usuario disappears from the confirmed Linea in the `EstadoTablero` after having appeared in that Linea, without a gesture of the Usuario, THE Tablero SHALL show the Comunica on that Linea exactly once with motivo `conexion`.
13. IF the browser denies the microphone, has no microphone or cannot open the microphone, THEN THE Sesion_Voz SHALL disconnect the Party just opened and SHALL resolve `{ ok: false, motivo: "microfono" }`.
14. IF the token request fails, the Servicio_Token responds with status 400 or 5xx, or the Party connection fails for a reason other than a full Party, THEN THE Sesion_Voz SHALL resolve `{ ok: false, motivo: "conexion" }`.
15. THE Tablero SHALL show the Comunica without any text in the Repisa and SHALL announce «La línea comunica» in the existing `aria-live` region while the Lampara blinks.
16. IF the Usuario is dragging the cable when a Comunica arrives, THEN THE Tablero SHALL apply the Comunica to the state, play `rebote` and blink the Lampara without interrupting the drag.
17. WHEN a Comunica happens, THE Tablero SHALL keep every Clavija operable by pointer and keyboard.
18. THE Reductor_Enchufe SHALL decide the cable behaviour for gestures, results and new `EstadoTablero` values without depending on React or the DOM, and SHALL be covered by Vitest tests for `{ ok: true }`, for each `ok: false` motivo, for a pending Intento, for a stale result and for a later connection loss.

### Requirement 9: Identidad y datos de sesión

**User Story:** Como abonado, quiero usar solo un nombre y un color durante la sesión, sin cuentas.

#### Acceptance Criteria

1. WHEN the page loads, THE aplicación SHALL generate an `identity` with the format `ab-` followed by 8 lower-case letters or digits.
2. THE Presencia SHALL use the name and Color_Cable confirmed in the subscriber card for every token request of the session.
3. THE aplicación SHALL NOT store the name, the Color_Cable or the `identity` beyond the browser session.

### Requirement 10: Documentación para ejecutar en local

**User Story:** Como desarrollador, quiero instrucciones para arrancar el proyecto con LiveKit, para probarlo y defenderlo en la demo.

#### Acceptance Criteria

1. THE README SHALL explain how to configure `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` in `.env.local` from `.env.example` with LiveKit Cloud.
2. THE README SHALL explain how to run a local LiveKit server with `livekit-server --dev` (`ws://localhost:7880`, key `devkey`, secret `secret`).
3. THE README SHALL explain how to test the acceptance scenario with two or more browsers, using headphones on the same computer.
4. THE README SHALL list the commands `npm run dev`, `npm test` and `npm run build`.
5. THE file `.env.example` SHALL contain `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` without real values and without `NEXT_PUBLIC_LIVEKIT_URL`.
6. THE file `docs/kiro-log.md` SHALL record how Kiro was used in this spec.
