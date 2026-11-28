---
inclusion: auto
name: livekit
description: Cómo conecta Centralita con LiveKit (tokens, dos salas por abonado, mensajes de la sala centralita, límites). Úsalo al tocar lib/party.ts, lib/centralita.ts, app/api/token, app/api/tablero o cualquier código de voz y presencia.
---

# LiveKit en Centralita

## Resultado de la prueba (sábado 28, rama prueba/livekit)

**Plan A confirmado.** Un mismo navegador mantiene dos conexiones de LiveKit a la vez sin problemas:

- La sala `centralita` (solo datos) y la sala `party-1` (micrófono) conectan en paralelo con `Promise.all`.
- `ActiveSpeakersChanged` en la sala de audio funciona mientras la de datos sigue abierta.
- `publishData` en modo fiable llega a los demás abonados de `centralita`: el mensaje de prueba y los mensajes `hablando` se recibieron sin pérdidas visibles.
- Al pulsar Salir, las dos salas se desconectan limpias y los demás reciben `ParticipantDisconnected`.

El plan B (una sola conexión y polling a `/api/tablero` cada 2 s) queda descartado. `/api/tablero` se mantiene como red de seguridad cada 5 s.

## Cómo se conecta

1. El navegador pide un token por sala: `POST /api/token` con `{ sala, nombre, identity }`.
2. La ruta valida la entrada, firma con `livekit-server-sdk` (`AccessToken`, `ttl` 10 min) y devuelve `{ token, url }`.
   - La URL se devuelve desde el servidor; no hay variables `NEXT_PUBLIC_`.
   - Sala `centralita`: `canPublish: false`, `canPublishData: true` (solo datos).
   - Salas de party: `canPublish: true` (micrófono).
3. El cliente hace `new Room()` y `room.connect(url, token)` por cada sala.
4. En la party: `room.localParticipant.setMicrophoneEnabled(true)` (pide permiso la primera vez) y `room.startAudio()`. Si el navegador bloquea el audio (`AudioPlaybackStatusChanged`), hace falta un gesto del usuario para llamar a `startAudio()`.
5. El audio remoto se reproduce con `track.attach()` en `TrackSubscribed` y se limpia con `track.detach()` en `TrackUnsubscribed`.
6. La misma `identity` se usa en las dos salas, así se cruza el abonado entre datos y audio.

Variables de entorno (solo servidor, en `.env.local`, que está en `.gitignore`):
`LIVEKIT_URL` (`wss://...livekit.cloud`), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.
`RoomServiceClient` necesita la URL con `https://` en lugar de `wss://`.

## Formato de los mensajes (sala centralita)

JSON en UTF-8 (`TextEncoder`), enviado con `publishData(datos, { reliable: true })`. Los tipos están en `MensajeCentralita` de `lib/tipos.ts`:

```json
{ "tipo": "enchufar",    "abonado": "ab-4774caef", "linea": "L01" }
{ "tipo": "desenchufar", "abonado": "ab-4774caef", "linea": "L01" }
{ "tipo": "hablando",    "abonado": "ab-4774caef", "linea": "L01", "hablando": true }
{ "tipo": "estado",      "tablero": { "lineas": { "...": "..." } } }
{ "tipo": "nueva_linea", "id": "L07", "nombre": "..." }
```

`abonado` es la `identity` (formato `ab-` + 8 caracteres aleatorios por sesión). El remitente también llega como segundo argumento de `DataReceived`.

## Lo aprendido para el código final

- **Deduplicar `hablando`.** `ActiveSpeakersChanged` salta varias veces por segundo y la prueba enviaba el mismo valor repetido (hasta 3 `true` seguidos en 1 s). Enviar solo cuando el valor cambie y con un máximo de 4 envíos por segundo.
- **Desconectar siempre** en `beforeunload` y al desmontar: la sala `centralita` gasta minutos del plan Build (5.000/mes) aunque no haya audio.
- **Probar con auriculares** cuando las dos pestañas están en el mismo equipo, para evitar eco.
- `DataReceived` no entrega los mensajes propios: el estado local hay que actualizarlo al enviar.
