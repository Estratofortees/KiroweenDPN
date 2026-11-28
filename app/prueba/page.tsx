"use client";

// PRUEBA TÉCNICA, no es código final. Solo vive en la rama prueba/livekit.
// Valida si un navegador aguanta DOS conexiones de LiveKit a la vez:
//   - sala "centralita": solo datos (sin publicar audio)
//   - sala "party-1": publica el micrófono

import { useEffect, useRef, useState } from "react";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type Participant,
  type RemoteTrack,
} from "livekit-client";

const SALA_DATOS = "centralita";
const SALA_AUDIO = "party-1";

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

async function pedirToken(sala: string, nombre: string, identity: string) {
  const r = await fetch("/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sala, nombre, identity }),
  });
  if (!r.ok) throw new Error(`/api/token ${r.status}: ${await r.text()}`);
  return (await r.json()) as { token: string; url: string };
}

function nombreDe(p: Participant) {
  return p.name || p.identity;
}

function participantesDe(room: Room | null): string[] {
  if (!room || room.state !== ConnectionState.Connected) return [];
  return [
    `${nombreDe(room.localParticipant)} (tú)`,
    ...Array.from(room.remoteParticipants.values()).map(nombreDe),
  ];
}

function hora() {
  return new Date().toLocaleTimeString("es-ES");
}

export default function Prueba() {
  const [nombre, setNombre] = useState("");
  const [dentro, setDentro] = useState(false);
  const [, setTick] = useState(0);
  const [hablando, setHablando] = useState<string[]>([]);
  const [registro, setRegistro] = useState<string[]>([]);
  const [audioBloqueado, setAudioBloqueado] = useState(false);

  const centralita = useRef<Room | null>(null);
  const party = useRef<Room | null>(null);
  const audios = useRef<HTMLDivElement>(null);
  const identity = useRef("");

  const refrescar = () => setTick((t) => t + 1);
  const apuntar = (linea: string) => setRegistro((r) => [`${hora()}  ${linea}`, ...r].slice(0, 50));

  // Al cerrar la pestaña o salir de la página, cortar las dos conexiones (cuentan minutos).
  useEffect(() => {
    const cortar = () => {
      centralita.current?.disconnect();
      party.current?.disconnect();
    };
    window.addEventListener("beforeunload", cortar);
    return () => {
      window.removeEventListener("beforeunload", cortar);
      cortar();
    };
  }, []);

  async function entrar() {
    const limpio = nombre.trim();
    if (!limpio) return;
    identity.current = `ab-${crypto.randomUUID().slice(0, 8)}`;
    setDentro(true);
    apuntar(`Entrando como ${limpio} (${identity.current})`);

    const datos = new Room();
    const voz = new Room();
    centralita.current = datos;
    party.current = voz;

    for (const [room, etiqueta] of [
      [datos, SALA_DATOS],
      [voz, SALA_AUDIO],
    ] as const) {
      room
        .on(RoomEvent.ParticipantConnected, (p) => {
          apuntar(`[${etiqueta}] entra ${nombreDe(p)}`);
          refrescar();
        })
        .on(RoomEvent.ParticipantDisconnected, (p) => {
          apuntar(`[${etiqueta}] sale ${nombreDe(p)}`);
          refrescar();
        })
        .on(RoomEvent.ConnectionStateChanged, (s) => {
          apuntar(`[${etiqueta}] estado: ${s}`);
          refrescar();
        });
    }

    // Sala de datos: mensajes recibidos.
    datos.on(RoomEvent.DataReceived, (payload, participante) => {
      apuntar(`[${SALA_DATOS}] mensaje de ${participante ? nombreDe(participante) : "?"}: ${decodificador.decode(payload)}`);
    });

    // Sala de audio: quién habla, y reproducir el audio de los demás.
    voz
      .on(RoomEvent.ActiveSpeakersChanged, (hablantes) => {
        setHablando(hablantes.map(nombreDe));
        // Prueba extra para el plan A: avisar a la centralita de si hablo yo.
        const yo = hablantes.some((h) => h.identity === voz.localParticipant.identity);
        enviar({ tipo: "hablando", abonado: identity.current, linea: "L01", hablando: yo });
      })
      .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio) audios.current?.appendChild(track.attach());
      })
      .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
        track.detach().forEach((el) => el.remove());
      })
      .on(RoomEvent.AudioPlaybackStatusChanged, () => setAudioBloqueado(!voz.canPlaybackAudio));

    try {
      const [td, tv] = await Promise.all([
        pedirToken(SALA_DATOS, limpio, identity.current),
        pedirToken(SALA_AUDIO, limpio, identity.current),
      ]);
      // Las dos conexiones a la vez, que es lo que queremos probar.
      await Promise.all([datos.connect(td.url, td.token), voz.connect(tv.url, tv.token)]);
      apuntar("Las dos conexiones están abiertas");
      await voz.localParticipant.setMicrophoneEnabled(true);
      apuntar(`Micrófono publicado en ${SALA_AUDIO}`);
      await voz.startAudio().catch(() => setAudioBloqueado(true));
    } catch (e) {
      apuntar(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
    }
    refrescar();
  }

  function enviar(mensaje: object) {
    const room = centralita.current;
    if (!room || room.state !== ConnectionState.Connected) return;
    room.localParticipant
      .publishData(codificador.encode(JSON.stringify(mensaje)), { reliable: true })
      .catch((e) => apuntar(`ERROR publishData: ${String(e)}`));
  }

  function enviarPrueba() {
    const m = { tipo: "prueba", abonado: identity.current, texto: `Hola desde ${nombre.trim()}`, enviado: hora() };
    enviar(m);
    apuntar(`[${SALA_DATOS}] enviado: ${JSON.stringify(m)}`);
  }

  async function salir() {
    await Promise.all([centralita.current?.disconnect(), party.current?.disconnect()]);
    centralita.current = null;
    party.current = null;
    setHablando([]);
    setDentro(false);
    apuntar("Desconectado de las dos salas");
  }

  // Fondo blanco solo para que se lea encima del fondo global de la app.
  return (
    <main style={{ background: "#fff", color: "#000", padding: 16, minHeight: "100vh" }}>
      <h1>Prueba LiveKit: dos conexiones a la vez</h1>

      {!dentro ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void entrar();
          }}
        >
          <label>
            Nombre <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={30} />
          </label>{" "}
          <button type="submit">Entrar</button>
        </form>
      ) : (
        <p>
          <button onClick={enviarPrueba}>Enviar mensaje de prueba a {SALA_DATOS}</button>{" "}
          <button onClick={() => void salir()}>Salir</button>{" "}
          {audioBloqueado && (
            <button onClick={() => void party.current?.startAudio().then(() => setAudioBloqueado(false))}>
              Activar audio
            </button>
          )}
        </p>
      )}

      <h2>Sala {SALA_DATOS} (solo datos): {centralita.current?.state ?? "desconectada"}</h2>
      <ul>{participantesDe(centralita.current).map((n) => <li key={n}>{n}</li>)}</ul>

      <h2>Sala {SALA_AUDIO} (micrófono): {party.current?.state ?? "desconectada"}</h2>
      <ul>{participantesDe(party.current).map((n) => <li key={n}>{n}</li>)}</ul>
      <p>Hablando ahora: {hablando.length ? hablando.join(", ") : "nadie"}</p>

      <h2>Registro</h2>
      <pre>{registro.join("\n")}</pre>

      <div ref={audios} hidden />
    </main>
  );
}
