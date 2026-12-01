# Documento de diseño: Voz y presencia

## Overview

Esta spec conecta el tablero de Centralita con LiveKit Cloud. Cada una de las 6 líneas de `config/lineas.ts` es una sala de audio de LiveKit con nombre fijo (`party-1` … `party-6`) y un máximo de 4 abonados. Al enchufar el cable en una clavija, el navegador pide un token a `/api/token`, entra en la sala y abre el micrófono. Al desenchufar, sale de la sala. Si se enchufa en otra línea, primero sale de la anterior.

La presencia (quién está en cada línea, con qué color de cable y quién habla) viaja por la sala de datos `centralita`, que cada navegador mantiene abierta mientras está en el tablero. Es la arquitectura ya probada en la rama `prueba/livekit` (steering `livekit.md`): dos conexiones por navegador, mensajes `MensajeCentralita` en modo fiable y `/api/tablero` como red de seguridad cada 5 s. Las pantallas no cambian: el estado se sigue leyendo en lámparas, pilotos y en el cable propio. El único cambio visual es que cada piloto encendido toma el color del cable de su abonado.

El diseño separa tres capas para que el código sea fácil de defender en la demo:

1. **Lógica pura en `lib/`** (sin React, sin DOM, sin red): validar peticiones de token, decidir acceso por capacidad, aplicar mensajes, completar colores, reconciliar con la instantánea de `/api/tablero`, limitar los envíos de `hablando`, ordenar la secuencia enchufar/desenchufar. Se prueba con Vitest y fast-check.
2. **Adaptadores de LiveKit**: `lib/party.ts` (navegador, `livekit-client`) y `lib/salas.ts` + rutas API (servidor, `livekit-server-sdk`).
3. **Pegamento React**: un hook `components/useVozPresencia.ts` que une los eventos del `Tablero` con la sesión de voz y entrega el `EstadoTablero` que pinta el tablero.

El contrato compartido `lib/tipos.ts` cambia en un solo punto, aprobado por el usuario (dueño de las tres specs): `onEnchufar` devuelve `Promise<ResultadoEnchufe>`. Así el tablero sabe si la entrada en la party ha ido bien y, si no, devuelve el cable con la misma animación que un rechazo local, suena el tono de comunica (`rebote`) y la lámpara de esa línea da un parpadeo corto de «comunica». No hay texto de aviso en la repisa. La decisión de qué hacer con cada resultado vive en un módulo puro, `lib/resultadoEnchufe.ts`, probado con Vitest.

El color del cable no va en los mensajes: se lee de los atributos del participante (`attributes.colorCable`), que el servidor firma dentro del token. `PilotoAbonado.tsx` recibe la lista de colores de los abonados en lugar de la cantidad; solo cambia el color de relleno.

## Architecture

```mermaid
graph TD
  subgraph Navegador
    Page[app/page.tsx] --> Hook[components/useVozPresencia.ts]
    Page --> Tablero[components/Tablero.tsx]
    Tablero -- onEnchufar / onDesenchufar / onSonido --> Hook
    Hook -- EstadoTablero + ResultadoEnchufe --> Tablero
    Tablero --> ResEnchufe[lib/resultadoEnchufe.ts<br/>pendiente, confirmada, comunica]
    Tablero --> Clavija[components/Clavija.tsx] --> Pilotos[components/visual/PilotoAbonado.tsx]
    Clavija --> Lampara[components/Lampara.tsx<br/>parpadeo de comunica]
    Hook --> Sesion[lib/sesionVoz.ts<br/>cola enchufar/desenchufar]
    Hook --> Presencia[lib/presencia.ts<br/>reconciliar, completar colores]
    Hook --> Centralita[lib/centralita.ts<br/>aplicarMensaje]
    Hook --> Hablando[lib/hablando.ts<br/>limitador]
    Sesion --> Party[lib/party.ts<br/>adaptador livekit-client]
  end
  subgraph "Servidor (Next API, Vercel)"
    Token[app/api/token] --> ValTok[lib/token.ts<br/>validar + decidirAcceso]
    Token --> Salas[lib/salas.ts<br/>asegurarSala, urlHttp]
    TableroApi[app/api/tablero] --> Salas
  end
  Party -- POST sala, nombre, identity, colorCable --> Token
  Hook -- GET cada 5 s --> TableroApi
  Party -- WebRTC --> LK[(LiveKit Cloud<br/>centralita + party-1..6)]
  Salas -- RoomServiceClient https --> LK
```

**Decisiones:**

- **Dos salas por navegador.** `centralita` (solo datos, `canPublish: false`) da presencia en tiempo real de todas las líneas, también de aquellas en las que el usuario no está. La sala de party lleva el audio. Ya está probado (steering `livekit.md`).
- **Color por atributos, no por mensaje.** El token de las dos salas lleva `attributes: { colorCable }`. Así el color llega a los demás sin tocar `MensajeCentralita` y `/api/tablero` lo lee de `listParticipants`. Alternativa descartada: añadir `color` al mensaje `enchufar`, que cambia el contrato y obliga al acuerdo de las tres specs.
- **Capacidad en varias barreras.** (1) `manejarSuelta` ya rechaza en el cliente si el estado muestra la línea llena (`capacidad: 4`). (2) `/api/token` cuenta participantes y responde `409` sin firmar token. (3) La sala se crea con `maxParticipants: 4`, así que LiveKit rechaza la quinta conexión (segunda barrera en el servidor, por si dos peticiones se cruzan). (4) Tras conectar, el cliente comprueba si ha entrado de más por una carrera y cede (`debeCeder`). Las tres últimas acaban en `{ ok: false, motivo: "llena" }`.
- **Salas aseguradas antes de cada token, sin `instrumentation.ts`.** Comprobado: LiveKit Cloud tiene ahora 0 salas. Cierra las vacías tras `emptyTimeout` y, si alguien entra, las vuelve a crear solas **sin** `maxParticipants`. Crear las salas al arrancar no sirve de nada: a los 10 minutos ya no existen. Por eso `/api/token`, justo antes de firmar cada token de party, llama a `asegurarSala` (crea la sala con `maxParticipants: 4` si no existe) y después cuenta participantes. No se usa `instrumentation.ts` ni se toca `next.config.mjs`.
- **El resultado del enchufe viaja en la promesa de `onEnchufar`.** Es el camino más corto entre la sesión de voz y el tablero: el tablero lanza el gesto y recibe su resultado, sin una prop paralela de «rechazos». Para el corte posterior no hace falta otro canal: el hook quita al usuario de `EstadoTablero` y el tablero detecta que su línea confirmada ha desaparecido sin un gesto propio (ver `lib/resultadoEnchufe.ts`).
- **Una cola serializa las operaciones de voz.** Enchufar y desenchufar son asíncronos. Una cola con contador de generación garantiza que como mucho hay una sala de party conectada y que un gesto antiguo no pisa a uno nuevo.

## Diagramas de secuencia

### Enchufar en una línea libre

```mermaid
sequenceDiagram
  participant U as Usuario
  participant T as Tablero
  participant H as useVozPresencia
  participant S as sesionVoz
  participant API as /api/token
  participant LK as LiveKit
  participant C as sala centralita

  U->>T: suelta el cable en L01
  T->>T: manejarSuelta → enchufar; reducirEnchufe → pendiente(L01, intento n)
  T->>H: onEnchufar("L01") (promesa), onSonido("enchufar")
  Note over T: mientras la promesa no se resuelve, el cable sigue enchufado
  H->>S: enchufar("L01")
  S->>API: POST {sala:"party-1", nombre, identity, colorCable}
  API->>LK: asegurarSala(party-1) (createRoom maxParticipants 4 si no existe)
  API->>LK: listParticipants(party-1) → 2 ocupantes
  API-->>S: 200 {token, url}
  S->>LK: room.connect(url, token)
  S->>LK: setMicrophoneEnabled(true), startAudio()
  S-->>H: evento {tipo:"conectado", linea:"L01"}
  H->>C: publishData {tipo:"enchufar", abonado, linea:"L01"}
  H->>H: aplicarMensaje (local, DataReceived no entrega los propios)
  S-->>T: promesa → {ok:true}
  T->>T: reducirEnchufe(resultado n) → confirmada(L01)
  H-->>T: EstadoTablero nuevo (yo en L01) → vista = true
```

### Línea llena o error: el cable vuelve

```mermaid
sequenceDiagram
  participant T as Tablero
  participant H as useVozPresencia
  participant S as sesionVoz
  participant API as /api/token

  T->>H: onEnchufar("L03") (intento n)
  H->>S: enchufar("L03")
  S->>API: POST {sala:"party-3", ...}
  API->>API: asegurarSala + listParticipants → 4 ocupantes
  API-->>S: 409 {error:"llena"} (no se firma token)
  S-->>T: promesa → {ok:false, motivo:"llena"}
  T->>T: reducirEnchufe(resultado n) → libre + efecto comunica(L03)
  T->>T: iniciarVuelta(sin sonido de llegada), onSonido("rebote")
  Note over T: la lámpara de L03 parpadea «comunica» ~1,2 s (fija con movimiento reducido)
```

### Corte posterior de la conexión

```mermaid
sequenceDiagram
  participant LK as LiveKit
  participant P as party.ts
  participant S as sesionVoz
  participant H as useVozPresencia
  participant C as centralita
  participant T as Tablero

  LK--xP: red caída; la reconexión automática se rinde
  P->>S: Disconnected no pedido → cortada()
  S-->>H: evento {tipo:"cortado", linea:"L01"}
  H->>C: {tipo:"desenchufar", linea:"L01"} (si sigue abierta)
  H->>H: aplicarMensaje(desenchufar) → yo fuera de L01
  H-->>T: EstadoTablero sin mí
  T->>T: reducirEnchufe(estado) → confirmada y vista, pero ya no estoy → efecto comunica(L01, "conexion")
  T->>T: iniciarVuelta, onSonido("rebote"), parpadeo en L01
```

### Cambiar de línea

```mermaid
sequenceDiagram
  participant T as Tablero
  participant H as useVozPresencia
  participant S as sesionVoz
  participant C as centralita

  T->>H: onDesenchufar("L01")
  H->>S: desenchufar()
  T->>H: onEnchufar("L02")
  H->>S: enchufar("L02")
  Note over S: la cola ejecuta en orden: primero sale de party-1
  S-->>H: desconectado L01
  H->>C: {tipo:"desenchufar", linea:"L01"}
  S-->>H: conectado L02
  H->>C: {tipo:"enchufar", linea:"L02"}
  S-->>T: promesa de L02 → {ok:true}
  Note over T: si llegara tarde un resultado de un intento anterior, reducirEnchufe lo ignora
```

### Presencia de los demás (observador)

```mermaid
sequenceDiagram
  participant A as Abonado A
  participant C as sala centralita
  participant O as Observador
  participant API as /api/tablero

  A->>C: {tipo:"enchufar", abonado:"ab-a", linea:"L01"}
  C-->>O: DataReceived
  O->>O: aplicarMensaje + completarAbonados(directorio de centralita)
  Note over O: 1 piloto en L01, color de A
  loop cada 5 s
    O->>API: GET
    API-->>O: {tablero}
    O->>O: reconciliar(local, instantánea)
  end
  A--xC: cierra la pestaña
  C-->>O: ParticipantDisconnected(ab-a)
  O->>O: quitarAbonado(ab-a) → piloto apagado
```

## Components and Interfaces

### `lib/token.ts` (nuevo, puro)

**Propósito:** validar la petición de token y decidir el acceso por capacidad. Sin `livekit-server-sdk`, para probarlo sin red.

```typescript
export interface PeticionToken {
  sala: string;        // "centralita" o una de LINEAS[].sala
  nombre: string;      // 1..30 caracteres tras trim
  identity: string;    // /^[\w-]{1,64}$/
  colorCable: string;  // uno de COLORES_CABLE
}

export type ResultadoValidacion =
  | { ok: true; peticion: PeticionToken }
  | { ok: false; error: string };

export type DecisionAcceso = "permitir" | "llena";

/** Salas a las que se emiten tokens: "centralita" y las de LINEAS. */
export function salasPermitidas(lineas: Linea[]): Set<string>;
export function validarPeticionToken(cuerpo: unknown, lineas: Linea[], colores: readonly string[]): ResultadoValidacion;
/** `ocupantes`: identities ya en la sala. Si `identity` ya está dentro (reconexión), se permite. */
export function decidirAcceso(ocupantes: string[], identity: string, capacidad: number): DecisionAcceso;
/** Capacidad de una sala: la de su línea; "centralita" no tiene límite propio (Infinity). */
export function capacidadDeSala(sala: string, lineas: Linea[]): number;
```

### `lib/salas.ts` (nuevo, servidor)

**Propósito:** crear o comprobar una sala de party justo antes de firmar su token y construir el cliente de LiveKit con la URL correcta (también con `ws://localhost:7880`).

```typescript
/** Parte de RoomServiceClient que usamos. Se inyecta para poder probar con un doble. */
export interface ClienteSalas {
  listRooms(nombres?: string[]): Promise<{ name: string; maxParticipants: number }[]>;
  createRoom(opts: { name: string; maxParticipants: number; emptyTimeout: number }): Promise<unknown>;
  listParticipants(sala: string): Promise<{ identity: string; name: string; attributes: Record<string, string> }[]>;
}

export const EMPTY_TIMEOUT_S = 600;
/** wss:// → https://, ws:// → http://. El resto se deja igual. */
export function urlHttp(urlLiveKit: string): string;
/** Lee las variables de entorno; null si falta alguna. Nunca registra su valor. */
export function configLiveKit(): { url: string; key: string; secret: string } | null;
export function crearClienteSalas(cfg: { url: string; key: string; secret: string }): ClienteSalas;
/** Crea la sala si no existe, con maxParticipants = linea.capacidad (4). Lanza si LiveKit no responde. */
export function asegurarSala(cliente: ClienteSalas, linea: Linea): Promise<void>;
```

No hay `instrumentation.ts`: las salas vacías desaparecen solas, así que solo tiene sentido asegurarlas en el momento de pedir el token.

### `app/api/token/route.ts` (modificado)

**Responsabilidades:**
- Validar con `validarPeticionToken`. Solo se aceptan `centralita` y `party-1` … `party-6` (las de `LINEAS`). Entrada no válida → `400`.
- Para una sala de party, en este orden y justo antes de firmar: `asegurarSala` (crea con `maxParticipants: 4` si no existe), `listParticipants`, `decidirAcceso`. Si ya hay 4 sin contar a la misma identity que se reconecta → `409 { error: "llena" }` y **no se firma token**.
- Firmar con `AccessToken(key, secret, { identity, name, ttl: "10m", attributes: { colorCable } })`.
- Grants: `centralita` → `canPublish: false, canPublishData: true`; party → `canPublish: true, canPublishData: true`. Siempre `canSubscribe: true`, `roomJoin: true`, `room: sala`.
- Responder `{ token, url }`. Nunca devolver ni registrar `LIVEKIT_API_SECRET`.
- Fallo al hablar con LiveKit → `503 { error: "sin_servicio" }`.

### `app/api/tablero/route.ts` (modificado)

Usa `crearClienteSalas` (corrige `ws://` → `http://`). Por cada línea, `listParticipants(sala)` y construye `Abonado` con `colorCable` de `attributes` (cadena vacía si falta). Sin más cambios.

### `lib/party.ts` (reescrito, adaptador del navegador)

**Propósito:** todo lo que toca `livekit-client`. Sin lógica de decisión. Usa la `url` que devuelve `/api/token`; se elimina por completo `NEXT_PUBLIC_LIVEKIT_URL`.

```typescript
export class ErrorToken extends Error {
  constructor(public motivo: "llena" | "no_valida" | "sin_servicio") { super(motivo); }
}
/** Sala llena detectada al conectar: LiveKit rechaza por maxParticipants, o debeCeder tras una carrera. */
export class ErrorSalaLlena extends Error {}
/** El micrófono falló (NotAllowedError, NotFoundError, NotReadableError). La sala ya se ha cerrado. */
export class ErrorMicro extends Error {
  constructor(public causa: string) { super(causa); }
}

export interface DatosAbonado { nombre: string; identity: string; colorCable: string }

/** POST /api/token. 409 → ErrorToken("llena"), 400 → "no_valida", otro → "sin_servicio". */
export function pedirToken(sala: string, datos: DatosAbonado): Promise<{ token: string; url: string }>;

export interface ManejadoresCentralita {
  alMensaje(m: MensajeCentralita, remitente: string | undefined): void;
  alCambiarDirectorio(dir: Directorio): void;   // nombre y color de cada participante
  alSalirParticipante(identity: string): void;
}
export function conectarCentralita(datos: DatosAbonado, h: ManejadoresCentralita): Promise<Room>;
export function publicar(room: Room, m: MensajeCentralita): Promise<void>; // reliable: true

export interface ManejadoresParty {
  alCambiarHablantes(identities: string[]): void;
  alCortarse(): void;                 // Disconnected no pedido por nosotros
  alNecesitarGesto(): void;           // AudioPlaybackStatusChanged con canPlaybackAudio = false
}
/** Conecta, comprueba que no sobra (debeCeder), abre micro, startAudio, adjunta audio remoto. */
export function entrarParty(sala: string, datos: DatosAbonado, h: ManejadoresParty): Promise<Room>;
/** Desconecta y quita todos los <audio> adjuntados. Idempotente. */
export function salirParty(room: Room): Promise<void>;
```

**Audio remoto:** en `TrackSubscribed` con `track.kind === "audio"`, `const el = track.attach()` y se añade a un contenedor oculto `<div data-audio-party hidden>` en `document.body`. En `TrackUnsubscribed`, `track.detach().forEach(e => e.remove())`. En `salirParty`, se vacía el contenedor.

**Errores al conectar:**
- `room.connect` rechazado porque la sala está llena (LiveKit aplica `maxParticipants`; llega como `ConnectionError` con `reason` `NotAllowed`) → `ErrorSalaLlena`. Hay que comprobar en la implementación el `reason` o el mensaje exacto que da `livekit-client` 2.25 para este caso y dejarlo comentado.
- `debeCeder` verdadero tras conectar → `salirParty(room)` y `ErrorSalaLlena`.
- `setMicrophoneEnabled(true)` lanza `NotAllowedError`, `NotFoundError` o `NotReadableError` → `salirParty(room)` (la sala recién abierta se cierra) y `ErrorMicro`.
- Cualquier otro error de `fetch` o de `room.connect` se deja pasar tal cual y la sesión lo trata como `"conexion"`.

### `lib/sesionVoz.ts` (nuevo, puro con dependencias inyectadas)

**Propósito:** ordenar enchufar/desenchufar y garantizar una sola sala de party a la vez. No conoce React ni `livekit-client`: recibe funciones.

```typescript
export interface ConexionParty { salir(): Promise<void> }

export interface DepsSesion {
  conectar(linea: Linea): Promise<ConexionParty>; // lanza ErrorToken / ErrorSalaLlena / ErrorMicro / Error
}

/** Eventos para la presencia (publicar en centralita). Los fallos de enchufe no son eventos: van en el resultado. */
export type EventoSesion =
  | { tipo: "conectado"; linea: LineaId }
  | { tipo: "desconectado"; linea: LineaId }
  | { tipo: "cortado"; linea: LineaId }; // Disconnected no pedido

export interface SesionVoz {
  /** Resuelve siempre (nunca rechaza). Un intento superado por otro gesto resuelve { ok: false, motivo: "conexion" }; el tablero lo ignora por viejo. */
  enchufar(linea: LineaId): Promise<ResultadoEnchufe>;
  desenchufar(): Promise<void>;
  /** La conexión actual se ha cortado (llamado por el adaptador). */
  cortada(): void;
  lineaActual(): LineaId | null;
  cerrar(): Promise<void>;
}

export function crearSesionVoz(lineas: Linea[], deps: DepsSesion, alEvento: (e: EventoSesion) => void): SesionVoz;

/**
 * Traduce un error de conexión al motivo del contrato:
 * - ErrorToken("llena") (409) o ErrorSalaLlena (LiveKit llena, debeCeder) → "llena"
 * - ErrorMicro (NotAllowed / NotFound / NotReadable)                     → "microfono"
 * - todo lo demás (fetch, 400, 5xx, room.connect)                          → "conexion"
 */
export function motivoDeError(e: unknown): MotivoEnchufe;
```

### `lib/presencia.ts` (nuevo, puro)

**Propósito:** completar nombre y color de los abonados, reconciliar con `/api/tablero` y decidir si un abonado sobra en una sala.

```typescript
export type Directorio = Record<string, { nombre: string; colorCable: string }>;

export function estadoVacio(lineas: Linea[]): EstadoTablero;
/** Rellena nombre y color desde el directorio cuando el abonado los tiene por defecto o vacíos. */
export function completarAbonados(estado: EstadoTablero, dir: Directorio): EstadoTablero;
/** Quita a un abonado de todas las líneas (salida de la sala centralita). */
export function quitarAbonado(estado: EstadoTablero, identity: string): EstadoTablero;
/** Marca quién habla en una línea a partir de la lista de hablantes de esa sala. */
export function marcarHablantes(estado: EstadoTablero, linea: LineaId, hablantes: string[]): EstadoTablero;

export interface EntradaReconciliar {
  local: EstadoTablero;
  instantanea: EstadoTablero;   // de /api/tablero
  yo: { identity: string; linea: LineaId | null; nombre: string; colorCable: string };
  recientes: Record<string, number>; // identity → ms del último mensaje aplicado
  ahora: number;
  graciaMs: number;              // 4000
}
export function reconciliar(e: EntradaReconciliar): EstadoTablero;

/** Tras conectar: true si `yo` no está entre los `capacidad` primeros por joinedAt (y luego identity). */
export function debeCeder(participantes: { identity: string; joinedAt: number }[], yo: string, capacidad: number): boolean;
```

### `lib/hablando.ts` (nuevo, puro)

```typescript
export interface Limitador { ultimoEnviado: boolean | null; ultimoMs: number; pendiente: boolean | null }
export const INTERVALO_HABLANDO_MS = 250; // 4 envíos por segundo como máximo

export function crearLimitador(): Limitador;
/** Decide si enviar `valor` ahora. Si toca esperar, lo deja pendiente y dice cuándo reintentar. */
export function decidirEnvio(l: Limitador, valor: boolean, ahora: number):
  { enviar: boolean; limitador: Limitador; reintentarEn: number | null };
```

### `components/useVozPresencia.ts` (nuevo, hook)

```typescript
export interface VozPresencia {
  estado: EstadoTablero;
  eventos: Pick<EventosTablero, "onEnchufar" | "onDesenchufar">;
  /** Llamar desde un gesto (pointerdown en el tablero) si el navegador bloqueó el audio. */
  desbloquearAudio(): void;
}
export function useVozPresencia(datos: DatosAbonado | null): VozPresencia;
```

**Responsabilidades:**
- Al montar con `datos`, conectar a `centralita`. Si falla, seguir con el sondeo de `/api/tablero` (la voz sigue funcionando).
- Crear la `SesionVoz` con `deps.conectar = (l) => entrarParty(l.sala, datos, manejadores)`.
- `onEnchufar(l)` → `return sesion.enchufar(l)` (la promesa llega tal cual al tablero); `onDesenchufar()` → `sesion.desenchufar()`.
- Por cada `EventoSesion`: `conectado` → publicar y aplicar `enchufar`; `desconectado` y `cortado` → publicar (si `centralita` está abierta) y aplicar `desenchufar`. En el caso `cortado`, esto quita al usuario de `EstadoTablero`, que es la señal que usa el tablero para devolver el cable. `conectado` se aplica antes de que se resuelva la promesa de `enchufar`.
- Sondear `GET /api/tablero` cada 5 s y aplicar `reconciliar`.
- Recibir hablantes de la party, aplicar `marcarHablantes` en local y enviar el propio `hablando` con `decidirEnvio`.
- Desconectar las dos salas en `beforeunload` y al desmontar.

### `lib/tipos.ts` (cambio de contrato aprobado)

Único cambio del contrato. Se documenta con comentarios en el propio archivo:

```typescript
/**
 * Resultado de intentar entrar en la party de una línea.
 * - ok: true  → el abonado está dentro con el micrófono abierto.
 * - ok: false → no ha entrado. El tablero devuelve el cable a la repisa, suena "rebote"
 *   y la lámpara de la línea parpadea «comunica».
 *   - "llena":     la party ya tiene `capacidad` abonados (409 de /api/token o LiveKit la rechaza).
 *   - "microfono": el navegador no da micrófono (permiso denegado, no hay o está ocupado).
 *   - "conexion":  fallo de red, de /api/token (400/5xx) o de LiveKit al conectar.
 */
export type ResultadoEnchufe = { ok: true } | { ok: false; motivo: "llena" | "microfono" | "conexion" };
export type MotivoEnchufe = Extract<ResultadoEnchufe, { ok: false }>["motivo"];

export interface EventosTablero {
  /** Pide entrar en la línea. La promesa se resuelve (no se rechaza) cuando se sabe si se ha entrado. */
  onEnchufar(lineaId: LineaId): Promise<ResultadoEnchufe>;
  onDesenchufar(lineaId: LineaId): void;
  onSonido(tipo: "enchufar" | "desenchufar" | "rebote"): void;
}
```

`NOOP_EVENTOS.onEnchufar` pasa a ser `() => Promise.resolve({ ok: true })`, así que los tests y pantallas que no usan voz siguen igual.

### `lib/resultadoEnchufe.ts` (nuevo, puro)

**Propósito:** decidir qué hace el tablero con su propio cable ante un gesto, un resultado de `onEnchufar` o un `EstadoTablero` nuevo. Sin React ni DOM. Sustituye al estado `optimista` de `Tablero.tsx`, que hoy se borra con cada `estado` nuevo y haría saltar el cable mientras la conexión está pendiente.

```typescript
export type FaseEnchufe =
  | "libre"       // cable en la repisa (o volviendo)
  | "pendiente"   // enchufado en el tablero, esperando la promesa de onEnchufar
  | "confirmada"; // la promesa ha dado ok

export interface EstadoEnchufe {
  linea: LineaId | null; // línea donde el tablero dibuja el cable
  fase: FaseEnchufe;
  intento: number;       // sube con cada gesto; un resultado con otro número es viejo
  vista: boolean;        // el usuario ya ha aparecido en `linea` dentro de EstadoTablero
}

export type AccionEnchufe =
  | { tipo: "enchufar"; linea: LineaId }                                  // gesto propio
  | { tipo: "desenchufar" }                                               // gesto propio
  | { tipo: "resultado"; intento: number; linea: LineaId; resultado: ResultadoEnchufe }
  | { tipo: "estado"; lineaEnEstado: LineaId | null };                    // lineaDeAbonado(estado, yo)

/** "comunica": devolver el cable (iniciarVuelta sin sonido de llegada), sonar "rebote" y parpadear la lámpara de `linea`. */
export type EfectoEnchufe = { tipo: "ninguno" } | { tipo: "comunica"; linea: LineaId; motivo: MotivoEnchufe };

export const ENCHUFE_INICIAL: EstadoEnchufe = { linea: null, fase: "libre", intento: 0, vista: false };
export const COMUNICA_MS = 1200; // duración del parpadeo de «comunica»

export function reducirEnchufe(s: EstadoEnchufe, a: AccionEnchufe): { estado: EstadoEnchufe; efecto: EfectoEnchufe };
```

**Mecanismo para el corte posterior (elegido por simple):** el hook ya quita al usuario de `EstadoTablero` cuando la sesión emite `cortado` (aplica `desenchufar`). El tablero pasa cada `estado` nuevo al reductor. Si la fase es `confirmada`, el usuario ya se había visto en su línea (`vista`) y ahora no está, el reductor devuelve `comunica` con motivo `"conexion"`. No hace falta prop nueva ni otro evento en el contrato. Se exige `vista` para no confundir el retraso normal (la promesa ha dado ok pero el estado con el usuario aún no ha llegado) con un corte.

### `components/Tablero.tsx` (cambio acordado)

- **Se elimina** la prop `rechazo` del diseño anterior y el texto de aviso en la repisa. El aviso es la lámpara más el tono de comunica.
- El estado `optimista` se sustituye por `EstadoEnchufe`. Vive en un `useRef` (el número de intento hace falta de forma síncrona al llamar a `onEnchufar`) y se refleja en un `useState` para pintar. `lineaActual = enchufe.linea`.
- Al enchufar (arrastre o Enter): `despachar({ tipo: "enchufar", linea })`, guardar `intento`, llamar a `ev.onEnchufar(linea)` y, al resolverse, `despachar({ tipo: "resultado", intento, linea, resultado })`. Si la promesa rechaza (no debería), se trata como `{ ok: false, motivo: "conexion" }`. Si el componente se ha desmontado, se ignora.
- Al desenchufar (soltar lejos, Escape, cambio de línea): `despachar({ tipo: "desenchufar" })`.
- Efecto sobre `estado`: `despachar({ tipo: "estado", lineaEnEstado: lineaDeAbonado(estado, abonadoId) })`.
- Efecto `comunica` (de un resultado o de un corte): si no hay arrastre en curso, `iniciarVuelta(finDelCable(objetivo.current, modoRef.current), false)` y `ev.onSonido("rebote")`, igual que el rechazo de `suelta.ts`. Se guarda `comunica = { linea, hasta: ahora + COMUNICA_MS }` para la lámpara. Como `iniciarVuelta` ya ha puesto `vuelta.current`, el efecto existente sobre `lineaActual` no lanza una segunda vuelta ni suena «desenchufar». Si el usuario está arrastrando, solo cambia el estado y el arrastre sigue.
- El rechazo local de `manejarSuelta` (línea llena según el estado) usa también el parpadeo de `comunica`, para que todos los «comunica» se vean igual.
- El `aria-live` existente dice «La línea comunica» durante el parpadeo. No se toca `lib/cuerda.ts` ni `lib/muelle.ts`.

### `components/Lampara.tsx` y `components/Clavija.tsx` (parpadeo de comunica)

- `Clavija` recibe `comunica?: boolean` y lo pasa a `Lampara`.
- Con `comunica`, `Lampara` alterna las imágenes que ya existen, `lampara/hablando.png` y `lampara/apagada.png`, con una animación CSS de pasos (3 destellos en `COMUNICA_MS`). Sin imágenes nuevas. La duración va en `styles/tokens.css` (`--duracion-comunica: 1.2s`).
- Con `prefers-reduced-motion`, se muestra `lampara/hablando.png` fija durante el mismo tiempo.
- Al terminar, la lámpara vuelve a su estado normal (`lamparaDeLinea`).

### `components/Clavija.tsx` y `components/visual/PilotoAbonado.tsx` (colores de los pilotos)

- `lib/estado.ts` añade `coloresDePilotos(est): (string | null)[]`: el `colorCable` de los primeros `MAX_PILOTOS` (4) abonados, en orden de llegada; `null` si el abonado no tiene color.
- `Clavija` recibe `coloresPilotos: (string | null)[]` en lugar de `pilotos: number` y los pasa a `PilotoAbonado` como `tonos`, convertidos con `tonoDeColor` (ya existe en `components/Cable.tsx`). Un color `null` o vacío se queda en `null`.
- `PilotoAbonado` recibe `tonos: (ColorCable | null)[]` **en lugar de** `cantidad`. Encendidos = `tonos.length` (máximo `maximo`). Se mantienen exactamente la forma, el tamaño (`RADIO = 3`, `PASO = 11`), el halo, el contorno y la transición de opacidad actuales. Solo cambia el relleno del núcleo: `var(--cable-${tono})` si hay tono; si es `null`, el degradado ámbar de hoy (`--luz-ambar-nucleo` → `--luz-ambar`). Ningún hex en el componente.

### `config/lineas.ts` y `app/page.tsx`

- `capacidad: 8` → `capacidad: 4` en las 6 líneas.
- `page.tsx`: identity con formato `ab-` + 8 caracteres; `useVozPresencia({ nombre, identity, colorCable })` tras confirmar la tarjeta; `estado` y `eventos` del hook al `Tablero`; `estado` también a `ProveedorSonido`.

### `README.md` y `.env.example`

- Cómo arrancar en local con LiveKit Cloud: copiar `.env.example` a `.env.local` y rellenar `LIVEKIT_URL` (`wss://…`), `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET`.
- Cómo arrancar con `livekit-server --dev`: `LIVEKIT_URL=ws://localhost:7880`, `LIVEKIT_API_KEY=devkey`, `LIVEKIT_API_SECRET=secret`. `urlHttp` convierte `ws://` en `http://` para el cliente de servidor.
- Prueba con dos o más navegadores y auriculares; comandos `npm run dev`, `npm test`, `npm run build`.
- `.env.example` con las tres variables sin valores reales y sin ninguna `NEXT_PUBLIC_LIVEKIT_URL`.

## Data Models

Se usan los tipos de `lib/tipos.ts`: `Linea`, `Abonado`, `EstadoTablero` y `MensajeCentralita` sin cambios; `EventosTablero` con `onEnchufar` asíncrono y los tipos nuevos `ResultadoEnchufe` y `MotivoEnchufe` (ver «Components and Interfaces»).

### `ResultadoEnchufe`

```typescript
type ResultadoEnchufe = { ok: true } | { ok: false; motivo: "llena" | "microfono" | "conexion" };
```

**Reglas:** la promesa de `onEnchufar` siempre se resuelve, nunca se rechaza. Se resuelve una sola vez por gesto. `ok: true` solo cuando la sala está conectada y el micrófono abierto.

### Atributos del participante (LiveKit)

```typescript
// En el token de las dos salas. LiveKit los propaga a todos los participantes.
type AtributosAbonado = { colorCable: string }; // uno de COLORES_CABLE, en minúsculas
```

**Reglas:** `colorCable` pertenece a `COLORES_CABLE`; si no, el token se rechaza (`400`). El `name` del participante es el nombre de la tarjeta (1..30 caracteres).

### Respuestas de `/api/token`

| Código | Cuerpo | Cuándo |
|---|---|---|
| 200 | `{ token, url }` | Acceso concedido |
| 400 | `{ error: "Datos no válidos" }` | Sala fuera del conjunto permitido, nombre vacío, identity o color no válidos |
| 409 | `{ error: "llena" }` | La party tiene 4 abonados y `identity` no está entre ellos |
| 500 | `{ error: "Servidor sin configurar" }` | Faltan variables de entorno |
| 503 | `{ error: "sin_servicio" }` | LiveKit no responde |

### Aviso de «comunica» (sin texto en la repisa)

| Causa | Motivo | Qué se ve y se oye |
|---|---|---|
| 409 de `/api/token`, LiveKit llena, `debeCeder` | `llena` | Cable a la repisa con muelle, `rebote`, lámpara de la línea parpadea 1,2 s |
| Micrófono denegado, ausente u ocupado | `microfono` | Igual |
| Red, `/api/token` 400/5xx, `room.connect` | `conexion` | Igual |
| Corte posterior (Disconnected no pedido) | `conexion` | Igual |
| Línea llena según el estado (`manejarSuelta`) | — | Igual (el rechazo local existente, con el parpadeo añadido) |

El motivo no se muestra al usuario; queda en el resultado para los tests y para `console.info` en desarrollo.

## Pseudocódigo de los algoritmos

### Cola de la sesión de voz

```typescript
function crearSesionVoz(lineas, deps, alEvento): SesionVoz {
  let cola: Promise<void> = Promise.resolve();
  let actual: { linea: LineaId; conexion: ConexionParty } | null = null;
  let generacion = 0; // sube con cada gesto; un resultado de una generación vieja se descarta

  // Toda operación entra en la cola y se ejecuta después de la anterior. Devuelve el resultado de esa operación.
  function enCola<T>(op: () => Promise<T>): Promise<T> {
    const r = cola.then(op, op);
    cola = r.then(() => undefined, () => undefined);
    return r;
  }

  async function salirDeActual() {
    if (!actual) return;
    const { linea, conexion } = actual;
    actual = null;
    await conexion.salir().catch(() => undefined); // salir nunca falla hacia fuera
    alEvento({ tipo: "desconectado", linea });
  }

  const VIEJO: ResultadoEnchufe = { ok: false, motivo: "conexion" }; // el tablero lo descarta por intento

  return {
    enchufar(id): Promise<ResultadoEnchufe> {
      const g = ++generacion;
      return enCola(async () => {
        if (actual?.linea === id) return { ok: true };   // ya está dentro
        await salirDeActual();                           // primero sale de la anterior
        if (g !== generacion) return VIEJO;              // otro gesto llegó después
        const linea = lineas.find((l) => l.id === id);
        if (!linea) return { ok: false, motivo: "conexion" };
        try {
          const conexion = await deps.conectar(linea);   // party.ts ya cerró la sala si falló el micro
          if (g !== generacion) { await conexion.salir(); return VIEJO; } // llegó tarde: se descarta
          actual = { linea: id, conexion };
          alEvento({ tipo: "conectado", linea: id });   // el hook aplica el estado antes de resolver
          return { ok: true };
        } catch (e) {
          return { ok: false, motivo: motivoDeError(e) };
        }
      });
    },
    desenchufar() { ++generacion; return enCola(salirDeActual); },
    cortada() {
      const linea = actual?.linea;
      if (!linea) return;
      actual = null; // la sala ya está cerrada
      alEvento({ tipo: "cortado", linea });
    },
    lineaActual: () => actual?.linea ?? null,
    cerrar() { ++generacion; return enCola(salirDeActual); },
  };
}
```

**Precondiciones:** `deps.conectar` devuelve una conexión ya abierta o lanza; `conexion.salir()` es idempotente.

**Postcondiciones:**
- En cualquier momento hay como mucho una `ConexionParty` abierta.
- Tras `enchufar(B)` estando en `A ≠ B`, se emite `desconectado(A)` antes que `conectado(B)` y antes de que se resuelva la promesa de `B`.
- Para una secuencia de gestos, el estado final corresponde al último gesto (o a un `ok: false` del último).
- Cada promesa de `enchufar` se resuelve exactamente una vez y nunca se rechaza.

**Invariante de la cola:** al empezar cada operación, la anterior ha terminado; `actual` solo se asigna en la operación de la generación vigente.

### Resultado del enchufe en el tablero

```typescript
const NADA: EfectoEnchufe = { tipo: "ninguno" };

function reducirEnchufe(s: EstadoEnchufe, a: AccionEnchufe): { estado: EstadoEnchufe; efecto: EfectoEnchufe } {
  switch (a.tipo) {
    case "enchufar": // gesto propio: el cable queda enchufado mientras se espera
      return { estado: { linea: a.linea, fase: "pendiente", intento: s.intento + 1, vista: false }, efecto: NADA };

    case "desenchufar": // gesto propio: invalida cualquier resultado pendiente
      return { estado: { linea: null, fase: "libre", intento: s.intento + 1, vista: false }, efecto: NADA };

    case "resultado": {
      // Viejo: el usuario ya ha desenchufado o cambiado de línea.
      if (a.intento !== s.intento || s.fase !== "pendiente" || a.linea !== s.linea) return { estado: s, efecto: NADA };
      if (a.resultado.ok) return { estado: { ...s, fase: "confirmada" }, efecto: NADA };
      return {
        estado: { linea: null, fase: "libre", intento: s.intento, vista: false },
        efecto: { tipo: "comunica", linea: a.linea, motivo: a.resultado.motivo },
      };
    }

    case "estado": {
      const aqui = s.linea !== null && a.lineaEnEstado === s.linea;
      // Sin ningún gesto todavía y el estado me pone en una línea (pantallas de prueba sin voz): se adopta.
      // Solo con intento 0: tras un desenchufar propio, el estado puede seguir mostrándome un momento
      // hasta que la sesión sale de la sala, y no hay que volver a enchufar el cable.
      if (s.intento === 0 && s.linea === null && a.lineaEnEstado !== null) {
        return { estado: { linea: a.lineaEnEstado, fase: "confirmada", intento: s.intento, vista: true }, efecto: NADA };
      }
      // Corte posterior: estaba confirmada, ya me había visto y he desaparecido.
      if (s.fase === "confirmada" && s.vista && !aqui && s.linea !== null) {
        return {
          estado: { linea: null, fase: "libre", intento: s.intento + 1, vista: false },
          efecto: { tipo: "comunica", linea: s.linea, motivo: "conexion" },
        };
      }
      // Pendiente o confirmada sin ver todavía: solo se apunta si ya aparezco. Nunca se suelta el cable.
      return { estado: aqui && !s.vista ? { ...s, vista: true } : s, efecto: NADA };
    }
  }
}
```

**Precondiciones:** `lineaEnEstado` es `lineaDeAbonado(estado, yo)`.

**Postcondiciones:**
- Con `fase = "pendiente"`, ninguna acción `estado` cambia `linea` ni produce efecto (el cable sigue enchufado).
- Un `resultado` cuyo `intento` no es el vigente no cambia nada.
- `ok: true` del intento vigente deja `fase = "confirmada"` con la misma `linea`.
- `ok: false` del intento vigente deja `linea = null` y produce exactamente un efecto `comunica` con esa línea y ese motivo.
- Solo hay `comunica` por corte si antes hubo `vista = true` en `fase = "confirmada"`.

### Ruta `/api/token`

```typescript
export async function POST(req: Request) {
  const cfg = configLiveKit();
  if (!cfg) return json({ error: "Servidor sin configurar" }, 500);

  const v = validarPeticionToken(await req.json().catch(() => null), LINEAS, COLORES_CABLE);
  if (!v.ok) return json({ error: "Datos no válidos" }, 400);
  const { sala, nombre, identity, colorCable } = v.peticion;

  const linea = LINEAS.find((l) => l.sala === sala); // undefined → centralita
  if (linea) {
    try {
      const cliente = crearClienteSalas(cfg);
      // LiveKit cierra las salas vacías y las recrea sin límite: se crea aquí con maxParticipants 4.
      await asegurarSala(cliente, linea);
      // Se cuenta justo antes de firmar. Una identity que ya está dentro (reconexión) no cuenta como nueva.
      const ocupantes = (await cliente.listParticipants(sala)).map((p) => p.identity);
      if (decidirAcceso(ocupantes, identity, linea.capacidad) === "llena") {
        return json({ error: "llena" }, 409);
      }
    } catch {
      return json({ error: "sin_servicio" }, 503);
    }
  }

  const at = new AccessToken(cfg.key, cfg.secret, { identity, name: nombre, ttl: "10m", attributes: { colorCable } });
  at.addGrant({ room: sala, roomJoin: true, canSubscribe: true, canPublish: !!linea, canPublishData: true });
  return json({ token: await at.toJwt(), url: cfg.url });
}
```

### Reconciliar con la instantánea

```typescript
function reconciliar({ local, instantanea, yo, recientes, ahora, graciaMs }: EntradaReconciliar): EstadoTablero {
  const reciente = (id: string) => ahora - (recientes[id] ?? -Infinity) < graciaMs;
  const lineas: EstadoTablero["lineas"] = {};
  // Durante un cambio de línea la instantánea puede traer a alguien en dos salas: se queda en la primera.
  const vistos = new Set<string>();

  for (const id of Object.keys(local.lineas)) {
    const loc = local.lineas[id]?.abonados ?? [];
    const ins = instantanea.lineas[id]?.abonados ?? [];
    const resultado: Abonado[] = [];

    // 1. Los demás: manda la instantánea, salvo los que cambiaron hace poco por mensaje.
    for (const a of ins) {
      if (a.identity === yo.identity || reciente(a.identity) || vistos.has(a.identity)) continue;
      vistos.add(a.identity);
      const previo = loc.find((x) => x.identity === a.identity);
      resultado.push({
        ...a,
        colorCable: a.colorCable || previo?.colorCable || "",
        hablando: previo?.hablando ?? false, // la instantánea no sabe quién habla
      });
    }
    // 2. Los recientes conservan su sitio local.
    for (const a of loc) if (a.identity !== yo.identity && reciente(a.identity)) resultado.push(a);
    // 3. Yo: manda la sesión, no la instantánea (que puede ir retrasada).
    if (yo.linea === id) {
      const previo = loc.find((x) => x.identity === yo.identity);
      resultado.push(previo ?? { identity: yo.identity, nombre: yo.nombre, colorCable: yo.colorCable,
        lineaActual: id, hablando: false, silenciado: false });
    }
    lineas[id] = { abonados: resultado, alguienHabla: resultado.some((a) => a.hablando) };
  }
  return { lineas };
}
```

**Precondiciones:** `local` tiene una entrada por cada línea de `LINEAS` y cada identity aparece en `local` como mucho en una línea. La `instantanea` puede traer identities repetidas entre salas.

**Postcondiciones:**
- Cada identity aparece como mucho en una línea, si la entrada local también lo cumple.
- `yo.identity` aparece en `yo.linea` y en ninguna otra.
- `reconciliar` es idempotente: aplicarlo dos veces con la misma instantánea y el mismo `ahora` da el mismo estado.

**Invariante del bucle:** tras procesar la línea `id`, ninguna identity de `resultado` está repetida.

### Limitador de `hablando`

```typescript
function decidirEnvio(l: Limitador, valor: boolean, ahora: number) {
  if (valor === l.ultimoEnviado) {
    return { enviar: false, limitador: { ...l, pendiente: null }, reintentarEn: null }; // sin cambio
  }
  const espera = l.ultimoMs + INTERVALO_HABLANDO_MS - ahora;
  if (espera <= 0) {
    return { enviar: true, limitador: { ultimoEnviado: valor, ultimoMs: ahora, pendiente: null }, reintentarEn: null };
  }
  return { enviar: false, limitador: { ...l, pendiente: valor }, reintentarEn: espera }; // se envía después
}
```

**Postcondiciones:** nunca se envían dos valores iguales seguidos; entre dos envíos pasan al menos 250 ms; si se queda pendiente, `reintentarEn > 0`.

### Ceder tras una carrera

```typescript
function debeCeder(ps: { identity: string; joinedAt: number }[], yo: string, capacidad: number): boolean {
  const orden = [...ps].sort((a, b) => a.joinedAt - b.joinedAt || a.identity.localeCompare(b.identity));
  const i = orden.findIndex((p) => p.identity === yo);
  return i >= capacidad; // los primeros `capacidad` se quedan
}
```

## Funciones clave con especificación formal

### `validarPeticionToken(cuerpo, lineas, colores)`

**Precondiciones:** ninguna sobre `cuerpo` (puede ser cualquier valor JSON o `null`).

**Postcondiciones:**
- `ok: true` si y solo si `sala ∈ salasPermitidas(lineas)`, `nombre.trim()` tiene de 1 a 30 caracteres, `identity` cumple `/^[\w-]{1,64}$/` y `colorCable.toLowerCase() ∈ colores`.
- Con `ok: true`, `peticion.nombre` es el nombre recortado y `peticion.colorCable` va en minúsculas.
- No lanza excepciones.

### `decidirAcceso(ocupantes, identity, capacidad)`

**Postcondiciones:** devuelve `"permitir"` si `identity ∈ ocupantes` o `|únicos(ocupantes)| < capacidad`; si no, `"llena"`.

### `asegurarSala(cliente, linea)`

**Precondiciones:** `cliente` autenticado.

**Postcondiciones:** si la sala no existía, se ha llamado a `createRoom({ name: linea.sala, maxParticipants: linea.capacidad, emptyTimeout: EMPTY_TIMEOUT_S })`. Si ya existía, no se recrea. Puede existir sin límite si alguien entró antes de que se asegurara (LiveKit la crea sola al unirse); en ese caso la capacidad la siguen imponiendo `decidirAcceso` y `debeCeder`.

### `urlHttp(url)`

**Postcondiciones:** `wss://x` → `https://x`; `ws://x` → `http://x`; cualquier otra entrada se devuelve igual.

### `completarAbonados(estado, dir)`

**Postcondiciones:** el conjunto de identities por línea no cambia; un abonado con color vacío o por defecto y presente en `dir` toma `dir[id].colorCable` y `dir[id].nombre`; un color ya válido no se sustituye.

### `coloresDePilotos(est)`

**Postcondiciones:** `coloresDePilotos(est).length === min(|est.abonados|, 4)` (igual que `pilotosDeLinea(est)`), y el elemento `i` es `est.abonados[i].colorCable`, o `null` si está vacío. Con `est` indefinido devuelve `[]`.

### `motivoDeError(e)`

**Postcondiciones:** `ErrorToken("llena")` o `ErrorSalaLlena` → `"llena"`; `ErrorMicro` → `"microfono"`; cualquier otro valor (incluidos `ErrorToken("no_valida")`, `ErrorToken("sin_servicio")`, `TypeError` de `fetch`, `ConnectionError` que no sea de sala llena, `undefined`) → `"conexion"`. No lanza.

## Ejemplo de uso

```typescript
// app/page.tsx (resumen)
const voz = useVozPresencia(nombre ? { nombre, identity: abonadoId, colorCable } : null);

<ProveedorSonido estado={voz.estado} miIdentity={abonadoId}>
  <Tablero
    nombre={nombre}
    estado={voz.estado}
    abonadoId={abonadoId}
    colorCable={colorCable}
    eventos={{ ...voz.eventos, onSonido: reproducir }}
  />
</ProveedorSonido>
```

```typescript
// Test del reductor del tablero, sin React
let s = ENCHUFE_INICIAL;
({ estado: s } = reducirEnchufe(s, { tipo: "enchufar", linea: "L03" }));            // pendiente, intento 1
({ estado: s } = reducirEnchufe(s, { tipo: "estado", lineaEnEstado: null }));       // sigue enchufado
const r = reducirEnchufe(s, { tipo: "resultado", intento: 1, linea: "L03", resultado: { ok: false, motivo: "llena" } });
expect(r.estado.linea).toBeNull();
expect(r.efecto).toEqual({ tipo: "comunica", linea: "L03", motivo: "llena" });
```

```typescript
// Test de la cola con dobles, sin LiveKit
const abiertas = new Set<string>();
const sesion = crearSesionVoz(LINEAS, {
  conectar: async (l) => { abiertas.add(l.id); return { salir: async () => { abiertas.delete(l.id); } }; },
}, (e) => eventos.push(e));
await Promise.all([sesion.enchufar("L01"), sesion.enchufar("L02")]);
expect(abiertas).toEqual(new Set(["L02"]));
```

## Correctness Properties

Las propiedades se prueban con fast-check sobre las funciones puras de `lib/`.

### Property 1: un abonado está como mucho en una línea

*Para toda* secuencia de `MensajeCentralita` aplicada con `aplicarMensaje` desde `estadoVacio(LINEAS)`, cada identity aparece en la lista de abonados de como mucho una línea.

**Validates: Requirements 6.2, 6.3**

### Property 2: el último mensaje manda

*Para toda* secuencia de mensajes `enchufar`/`desenchufar`, la línea en la que acaba cada abonado es la del último `enchufar` posterior a su último `desenchufar`, o ninguna.

**Validates: Requirements 4.7, 4.8, 6.2**

### Property 3: la validación del token solo admite salas permitidas

*Para toda* cadena `sala`, `validarPeticionToken({ sala, ...válidos })` devuelve `ok: true` si y solo si `sala ∈ {"centralita", "party-1", …, "party-6"}`.

**Validates: Requirements 2.1, 2.2**

### Property 4: la validación del token solo admite colores de la paleta

*Para toda* cadena `colorCable`, la validación acepta si y solo si su versión en minúsculas está en `COLORES_CABLE`, y la petición validada lleva el color en minúsculas.

**Validates: Requirements 2.1, 2.4**

### Property 5: nunca se concede plaza por encima de la capacidad

*Para toda* lista de ocupantes y toda identity nueva, si `decidirAcceso` permite la entrada a una identity que no estaba, entonces el número de ocupantes únicos era menor que `capacidad`. Si se añaden las identities permitidas una a una, el total nunca supera `capacidad`.

**Validates: Requirements 3.2, 3.3**

### Property 6: solo cede quien sobra

*Para toda* lista de participantes con identities únicas, el número de participantes para los que `debeCeder` es `false` es `min(n, capacidad)`, y esos son los de menor `joinedAt`.

**Validates: Requirements 3.6**

### Property 7: los colores se conservan

*Para todo* estado y directorio, `completarAbonados` no cambia qué identities hay en cada línea, y el color de cada abonado es el del directorio si el suyo estaba vacío o era el de por defecto, o el suyo en otro caso. `coloresDePilotos` devuelve exactamente los colores de los primeros `min(n, 4)` abonados, en orden de llegada, con `null` para los que no tienen color.

**Validates: Requirements 6.4, 6.11, 6.12, 6.13**

### Property 8: reconciliar es idempotente

*Para toda* entrada de `reconciliar`, `reconciliar({ ...e, local: reconciliar(e) })` es igual a `reconciliar(e)`.

**Validates: Requirements 6.6**

### Property 9: reconciliar respeta la sesión propia y la unicidad

*Para toda* entrada, en el resultado `yo.identity` aparece en `yo.linea` y solo ahí (o en ninguna si `yo.linea` es `null`), y ninguna identity aparece en dos líneas.

**Validates: Requirements 6.3, 6.7**

### Property 10: una sola sala de party abierta

*Para toda* secuencia de `enchufar`/`desenchufar` lanzada sin esperar entre ellas, con un `conectar` doble que puede tardar o fallar al azar, en ningún momento hay más de una conexión abierta, y al final la conexión abierta (si la hay) es la del último gesto `enchufar` que no falló y no fue seguido por un `desenchufar`. Además, cada promesa de `enchufar` se resuelve una vez, nunca se rechaza, y la del último gesto da `ok: true` si y solo si su conexión es la que queda abierta.

**Validates: Requirements 4.4, 4.5, 4.6, 8.2**

### Property 11: al cambiar de línea, primero se sale

*Para toda* secuencia, en la lista de eventos cada `conectado(B)` va precedido del `desconectado(A)` de la conexión anterior, si la había.

**Validates: Requirements 4.3**

### Property 12: el limitador de `hablando` no repite ni satura

*Para toda* secuencia de pares (valor, instante) con instantes crecientes, los envíos que produce `decidirEnvio` alternan de valor y están separados al menos `INTERVALO_HABLANDO_MS`.

**Validates: Requirements 7.3, 7.4**

### Property 13: `urlHttp` solo cambia el esquema

*Para todo* host `h` (incluido `localhost:7880`), `urlHttp("wss://" + h) === "https://" + h` y `urlHttp("ws://" + h) === "http://" + h`. Cualquier otra cadena se devuelve igual.

**Validates: Requirements 1.6, 10.2**

### Property 14: mientras está pendiente, el cable sigue enchufado

*Para todo* `EstadoEnchufe` en fase `pendiente` y toda secuencia de acciones `estado` (con cualquier `lineaEnEstado`), `reducirEnchufe` no cambia `linea` ni `fase` y no produce efectos.

**Validates: Requirements 8.4**

### Property 15: un resultado viejo no cambia nada

*Para todo* estado `s` y todo `resultado` cuyo `intento` no es `s.intento` o cuya `linea` no es `s.linea`, `reducirEnchufe(s, resultado)` devuelve `s` sin efecto. En particular, tras un `desenchufar` o un `enchufar` en otra línea, el resultado del intento anterior se ignora.

**Validates: Requirements 8.10**

### Property 16: el resultado vigente decide el cable

*Para todo* estado en fase `pendiente` en la línea `L` y todo `ResultadoEnchufe` del intento vigente: con `ok: true`, la línea sigue siendo `L`, la fase pasa a `confirmada` y no hay efecto; con `ok: false` y motivo `m`, la línea pasa a `null` y hay exactamente un efecto `{ tipo: "comunica", linea: L, motivo: m }`.

**Validates: Requirements 8.5, 8.6, 8.7, 8.8**

### Property 17: un corte posterior devuelve el cable una sola vez

*Para todo* estado `confirmada` y `vista` en la línea `L`, una acción `estado` con `lineaEnEstado ≠ L` produce `comunica(L, "conexion")` y deja `linea = null`; las acciones `estado` siguientes no producen más efectos. Sin `vista`, ninguna acción `estado` produce `comunica`.

**Validates: Requirements 8.12**

### Property 18: cada error tiene su motivo

*Para todo* valor `e`, `motivoDeError(e)` es `"llena"` si y solo si `e` es `ErrorToken("llena")` o `ErrorSalaLlena`, `"microfono"` si y solo si `e` es `ErrorMicro`, y `"conexion"` en otro caso. Nunca lanza.

**Validates: Requirements 3.4, 3.7, 8.13, 8.14**

## Error Handling

### Línea llena

**Condición:** `/api/token` responde `409` (sin token), LiveKit rechaza la conexión por `maxParticipants` (`ErrorSalaLlena`), o `debeCeder` es `true` tras conectar.
**Respuesta:** `onEnchufar` resuelve `{ ok: false, motivo: "llena" }`. El cable vuelve a la repisa con el muelle, suena `rebote` (tono de comunica) y la lámpara de la línea parpadea `COMUNICA_MS`.
**Recuperación:** ninguna automática. El usuario puede volver a intentarlo.

### Sin permiso de micrófono

**Condición:** `setMicrophoneEnabled(true)` lanza (`NotAllowedError`, `NotFoundError`, `NotReadableError`).
**Respuesta:** `party.ts` desconecta la sala recién abierta y lanza `ErrorMicro`; `onEnchufar` resuelve `{ ok: false, motivo: "microfono" }`. Mismo «comunica».
**Recuperación:** el usuario concede el permiso en el navegador y enchufa otra vez.

### Fallo de conexión

**Condición:** `fetch` falla, `/api/token` responde `400` o `5xx`, o `room.connect` lanza por otra causa.
**Respuesta:** `{ ok: false, motivo: "conexion" }`. Mismo «comunica».
**Recuperación:** reintento manual.

### Corte durante la llamada

**Condición:** `RoomEvent.Disconnected` en la sala de party sin que lo haya pedido la sesión (por ejemplo, red caída tras agotar la reconexión automática de LiveKit).
**Respuesta:** `sesion.cortada()` → evento `cortado`. El hook publica `desenchufar` en `centralita` si sigue abierta y lo aplica en local, con lo que el usuario desaparece de `EstadoTablero`. `reducirEnchufe` lo detecta (fase `confirmada`, `vista`) y devuelve `comunica(L, "conexion")`: mismo «comunica».
**Recuperación:** reintento manual.

### Resultado que llega tarde

**Condición:** el usuario desenchufa o cambia de línea antes de que se resuelva la promesa de `onEnchufar`.
**Respuesta:** la sesión cierra la conexión sobrante y resuelve la promesa; `reducirEnchufe` ve que el intento no es el vigente y la ignora. Ni vuelta, ni sonido, ni parpadeo.

### Rechazo durante un arrastre

**Condición:** llega un `comunica` mientras el usuario arrastra el cable: el usuario ha cogido un cable aún pendiente y llega su `ok: false`, o hay un corte. Coger el cable no es un gesto para el reductor; solo lo es soltarlo.
**Respuesta:** se actualiza el estado (`linea = null`, así que el arrastre pasa a contar como salido de la repisa) y la lámpara parpadea, con `rebote`. No se lanza la vuelta ni se interrumpe el arrastre. Al soltar, `manejarSuelta` decide como siempre.

### Audio bloqueado por el navegador

**Condición:** `AudioPlaybackStatusChanged` con `room.canPlaybackAudio === false`.
**Respuesta:** el hook llama a `room.startAudio()` en el siguiente `pointerdown` sobre el tablero. Sin aviso de texto: el enchufe ya es un gesto y casi siempre basta.

### Sala `centralita` no disponible

**Condición:** falla `conectarCentralita`.
**Respuesta:** la voz sigue funcionando. La presencia se actualiza solo con el sondeo de `/api/tablero` cada 5 s. Se reintenta la conexión cada 15 s.

### Servidor sin configurar

**Condición:** faltan `LIVEKIT_URL`, `LIVEKIT_API_KEY` o `LIVEKIT_API_SECRET`.
**Respuesta:** `/api/token` y `/api/tablero` responden `500` sin detalles y registran un aviso sin mostrar valores. En el cliente, enchufar da `{ ok: false, motivo: "conexion" }`.

## Testing Strategy

### Pruebas unitarias (Vitest)

- `lib/token.ts`: casos de entrada inválida (cuerpo `null`, tipos erróneos, nombre de 31 caracteres, sala `party-7`, color fuera de paleta).
- `lib/salas.ts`: `asegurarSala` con un `ClienteSalas` doble (crea con `maxParticipants: 4` si no existe, no crea si existe, lanza si LiveKit falla); `urlHttp` con `wss://…livekit.cloud` y `ws://localhost:7880`.
- `lib/centralita.ts`: un test por variante de mensaje.
- `lib/presencia.ts`: `completarAbonados`, `quitarAbonado`, `marcarHablantes` y `reconciliar` con ejemplos concretos (instantánea retrasada para mí, mensaje reciente que gana).
- `lib/estado.ts`: `coloresDePilotos` con 0, 2 y 6 abonados y con un abonado sin color (`null`).
- `lib/sesionVoz.ts`: cambio de línea (resuelve `ok: true` tras `desconectado` de la anterior), `enchufar` dos veces en la misma línea, `conectar` que lanza cada tipo de error (resultado con su motivo), `cortada` (evento `cortado`), intento superado por otro gesto (cierra la conexión sobrante y no emite `conectado`).
- `lib/resultadoEnchufe.ts` (sin React ni DOM), un test por caso pedido:
  - `ok: true` → el cable sigue enchufado en la línea, fase `confirmada`, sin efecto.
  - `ok: false` con `"llena"`, `"microfono"` y `"conexion"` (test parametrizado) → `linea = null` y efecto `comunica` con esa línea y ese motivo (el tablero lo traduce en vuelta + `rebote` + parpadeo).
  - Pendiente → varias acciones `estado` (sin mí, con otro estado) no sueltan el cable.
  - Viejo → `enchufar(L01)`, `desenchufar`, resultado del intento 1: sin cambios; `enchufar(L01)`, `enchufar(L02)`, resultado `ok: false` del intento 1: sigue pendiente en L02.
  - Corte posterior → `enchufar`, `ok: true`, `estado` con mí en la línea, `estado` sin mí → `comunica(L, "conexion")`; un segundo `estado` sin mí no repite el efecto.
  - Arranque sin gestos con el estado que me pone en una línea → se adopta como confirmada (compatibilidad con las pantallas y tests actuales).
- `motivoDeError`: un ejemplo por tipo de error.
- Rutas API: `POST /api/token` con `livekit-server-sdk` sustituido por dobles (`vi.mock`), para comprobar 400 (sala `party-7`, color fuera de paleta), 409 sin token firmado cuando ya hay 4, 200 cuando la identity ya está dentro, 503, que se llama a `createRoom` con `maxParticipants: 4` antes de `listParticipants`, y que el token lleva `attributes.colorCable`.

### Pruebas basadas en propiedades

**Librería:** fast-check (ya instalada). Mínimo 100 ejecuciones por propiedad. Generadores: identities `ab-[a-z0-9]{8}`, líneas de `LINEAS`, colores de `COLORES_CABLE` más cadenas arbitrarias, secuencias de `MensajeCentralita`, secuencias de gestos con retrasos aleatorios para la cola, secuencias de `AccionEnchufe` (gestos, resultados con intentos al azar, estados) para el reductor. Cada test indica la propiedad del diseño que valida.

### Pruebas de integración y manuales

- Playwright no cubre LiveKit real. Se añade un test de `Tablero` con un `onEnchufar` doble que resuelve `{ ok: false, motivo: "llena" }` tras 300 ms: durante la espera el cable sigue en la clavija; después vuelve a la repisa, suena `rebote` y la lámpara tiene la clase de «comunica». Otro con `onEnchufar` que no se resuelve hasta después de un `estado` nuevo, para comprobar que el cable no salta.
- Los tests actuales que pasan `eventos` sin `onEnchufar` siguen igual gracias a `NOOP_EVENTOS` (`Promise.resolve({ ok: true })`).
- Prueba manual con LiveKit Cloud (auriculares), que corresponde a los criterios de aceptación: dos navegadores en la misma party se oyen; un tercero ve 2 pilotos con sus colores; al desenchufar, el piloto se apaga en pocos segundos; un quinto no entra en una party llena.

## Rendimiento

- `/api/tablero`: 6 llamadas a `listParticipants` por consulta y por cliente cada 5 s. Con 5 personas son 6 consultas por segundo a LiveKit, dentro de lo razonable para la demo. Las 6 se lanzan en paralelo con `Promise.all`.
- `hablando`: como mucho 4 mensajes por segundo por abonado.
- El estado se recalcula solo cuando llega un mensaje o una instantánea. Si `reconciliar` devuelve un estado igual (comparación por JSON), no se actualiza React, para no repintar el `Tablero` sin motivo.

## Seguridad

- `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET` solo se leen en el servidor (`lib/salas.ts` y rutas API). Se elimina por completo `NEXT_PUBLIC_LIVEKIT_URL` (de `lib/party.ts`, `.env.example` y el README): la URL llega en la respuesta de `/api/token`.
- `/api/token` no firma ningún token para una party llena.
- Tokens de 10 minutos y de una sola sala. La sala se restringe a un conjunto cerrado, así que no se pueden pedir tokens para salas inventadas.
- La sala `centralita` no permite publicar audio.
- Validación de toda la entrada de `/api/token` y color restringido a la paleta.
- Riesgo aceptado: no hay autenticación (no hay cuentas, por diseño del producto). Alguien podría pedir tokens con identities ajenas. Para una demo de 2 a 5 personas es aceptable.

## Dependencias

- `livekit-client` 2.25.0 y `livekit-server-sdk` 2.20.1, ya instalados. No se añaden dependencias.
- LiveKit Cloud (plan Build) o `livekit-server --dev` en local (`ws://localhost:7880`, `devkey` / `secret`).
- Next 14 sin cambios en `next.config.mjs` (no hay `instrumentation.ts`).

## Cambios fuera de esta spec (para revisar)

| Archivo | Cambio | Spec dueña | Estado |
|---|---|---|---|
| `lib/tipos.ts` | `onEnchufar(lineaId): Promise<ResultadoEnchufe>`; tipos nuevos `ResultadoEnchufe` y `MotivoEnchufe`, documentados con comentarios | las tres | Aprobado por el usuario (dueño de las tres specs) |
| `components/Tablero.tsx` | `NOOP_EVENTOS.onEnchufar` → `Promise.resolve({ ok: true })`; `optimista` sustituido por `lib/resultadoEnchufe.ts`; vuelta + `rebote` + «comunica» ante `ok: false` o corte. Sin prop `rechazo` ni aviso de texto | tablero-y-cable | Aprobado por el usuario |
| `lib/resultadoEnchufe.ts` | Nuevo, puro | tablero-y-cable | Aprobado por el usuario |
| `components/Clavija.tsx`, `components/Lampara.tsx` | Prop `comunica` y parpadeo con las imágenes de lámpara existentes; fijo con movimiento reducido | tablero-y-cable / aspecto-centralita | Aprobado por el usuario |
| `components/visual/PilotoAbonado.tsx`, `components/Clavija.tsx`, `lib/estado.ts` | `tonos` en lugar de `cantidad`; `coloresDePilotos` | aspecto-centralita / tablero-y-cable | Aprobado por el usuario |
| `styles/tokens.css` | `--duracion-comunica: 1.2s` | aspecto-centralita | Nuevo token |
| `config/lineas.ts` | `capacidad: 4` | tablero-y-cable | Pedido por el usuario |

El «comunica» no añade texto a la repisa: se lee en la lámpara y se oye en el tono, como pide el principio «el estado se lee en lámparas y cables». Solo el `aria-live` existente lo anuncia para lectores de pantalla.
