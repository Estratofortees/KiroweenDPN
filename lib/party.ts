import {
  ConnectionError,
  DisconnectReason,
  Room,
  RoomEvent,
  Track,
  type Participant,
  type RemoteTrack,
} from "livekit-client";
import { decodificarMensaje, codificarMensaje } from "./centralita";
import type { Directorio } from "./presencia";
import { debeCeder } from "./presencia";
import { ErrorMicro, ErrorSalaLlena, ErrorToken } from "./sesionVoz";
import type { MensajeCentralita } from "./tipos";
import { SALA_CENTRALITA } from "./tipos";

// Adaptador del navegador: todo lo que toca livekit-client. Sin lógica de decisión.
// Dos conexiones por abonado (plan A, probado el sábado): centralita (datos) y la party (audio).
// La URL de LiveKit llega en la respuesta de /api/token: no hay variables NEXT_PUBLIC_.

export { ErrorMicro, ErrorSalaLlena, ErrorToken };

export interface DatosAbonado {
  nombre: string;
  identity: string;
  colorCable: string;
}

/** POST /api/token. 409 → ErrorToken("llena"), 400 → "no_valida", otro → "sin_servicio". */
export async function pedirToken(sala: string, datos: DatosAbonado): Promise<{ token: string; url: string }> {
  let r: Response;
  try {
    r = await fetch("/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sala, ...datos }),
    });
  } catch {
    throw new ErrorToken("sin_servicio");
  }
  if (r.status === 409) throw new ErrorToken("llena");
  if (r.status === 400) throw new ErrorToken("no_valida");
  if (!r.ok) throw new ErrorToken("sin_servicio");
  return (await r.json()) as { token: string; url: string };
}

function datosDe(p: Participant): { nombre: string; colorCable: string } {
  return { nombre: p.name || p.identity, colorCable: p.attributes?.colorCable ?? "" };
}

// ---------- Sala centralita (datos) ----------

export interface ManejadoresCentralita {
  alMensaje(m: MensajeCentralita, remitente: string | undefined): void;
  /** Nombre y color de cada participante de centralita (incluido uno mismo). */
  alCambiarDirectorio(dir: Directorio): void;
  alEntrarParticipante(identity: string): void;
  alSalirParticipante(identity: string): void;
}

export async function conectarCentralita(datos: DatosAbonado, h: ManejadoresCentralita): Promise<Room> {
  const room = new Room();
  const avisarDirectorio = () => {
    const dir: Directorio = { [room.localParticipant.identity]: datosDe(room.localParticipant) };
    for (const p of room.remoteParticipants.values()) dir[p.identity] = datosDe(p);
    h.alCambiarDirectorio(dir);
  };
  room
    .on(RoomEvent.DataReceived, (payload, participante) => {
      const m = decodificarMensaje(payload);
      if (m) h.alMensaje(m, participante?.identity);
    })
    .on(RoomEvent.ParticipantConnected, (p) => {
      avisarDirectorio();
      h.alEntrarParticipante(p.identity);
    })
    .on(RoomEvent.ParticipantDisconnected, (p) => {
      avisarDirectorio();
      h.alSalirParticipante(p.identity);
    })
    .on(RoomEvent.ParticipantAttributesChanged, avisarDirectorio)
    .on(RoomEvent.ParticipantNameChanged, avisarDirectorio);

  const { token, url } = await pedirToken(SALA_CENTRALITA, datos);
  await room.connect(url, token);
  avisarDirectorio();
  return room;
}

/** Publica un mensaje en modo fiable. DataReceived no entrega los propios: el estado local se aplica aparte. */
export async function publicar(room: Room, m: MensajeCentralita): Promise<void> {
  await room.localParticipant.publishData(codificarMensaje(m), { reliable: true });
}

/** Envía un mensaje solo a un participante (p. ej. la foto del estado a quien acaba de entrar). */
export async function publicarA(room: Room, m: MensajeCentralita, identity: string): Promise<void> {
  await room.localParticipant.publishData(codificarMensaje(m), { reliable: true, destinationIdentities: [identity] });
}

// ---------- Sala de la party (audio) ----------

export interface ManejadoresParty {
  alCambiarHablantes(identities: string[]): void;
  /** Disconnected que no hemos pedido nosotros. */
  alCortarse(): void;
  /** AudioPlaybackStatusChanged con canPlaybackAudio = false: hace falta un gesto. */
  alNecesitarGesto(): void;
}

const salidasPedidas = new WeakSet<Room>();

function contenedorAudio(): HTMLElement {
  let el = document.querySelector<HTMLElement>("[data-audio-party]");
  if (!el) {
    el = document.createElement("div");
    el.setAttribute("data-audio-party", "");
    el.hidden = true;
    document.body.appendChild(el);
  }
  return el;
}

function vaciarAudio(): void {
  document.querySelector("[data-audio-party]")?.replaceChildren();
}

/**
 * ¿La conexión se rechazó por sala llena? LiveKit 2.x lo devuelve como ConnectionError con
 * reason NotAllowed y el mensaje del servidor ("room is full" / "max participants").
 */
function esSalaLlena(e: unknown): boolean {
  if (!(e instanceof ConnectionError)) return false;
  return /full|max.?participants/i.test(e.message);
}

/** Conecta, comprueba que no sobra (debeCeder), abre micro, startAudio y adjunta el audio remoto. */
export async function entrarParty(
  sala: string,
  datos: DatosAbonado,
  capacidad: number,
  h: ManejadoresParty,
): Promise<Room> {
  const { token, url } = await pedirToken(sala, datos);
  const room = new Room({ adaptiveStream: true, dynacast: true });

  room
    .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
      if (track.kind === Track.Kind.Audio) contenedorAudio().appendChild(track.attach());
    })
    .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      track.detach().forEach((el) => el.remove());
    })
    .on(RoomEvent.ActiveSpeakersChanged, (hablantes) => h.alCambiarHablantes(hablantes.map((p) => p.identity)))
    .on(RoomEvent.AudioPlaybackStatusChanged, () => {
      if (!room.canPlaybackAudio) h.alNecesitarGesto();
    })
    .on(RoomEvent.Disconnected, (motivo?: DisconnectReason) => {
      vaciarAudio();
      if (!salidasPedidas.has(room)) {
        console.info("Party cortada", motivo);
        h.alCortarse();
      }
    });

  try {
    await room.connect(url, token);
  } catch (e) {
    if (esSalaLlena(e)) throw new ErrorSalaLlena();
    throw e;
  }

  // Carrera: dos tokens firmados a la vez pueden dejar a 5 dentro. Cede quien llegó el último.
  const participantes = [room.localParticipant, ...room.remoteParticipants.values()].map((p) => ({
    identity: p.identity,
    joinedAt: p.joinedAt?.getTime() ?? Date.now(),
  }));
  if (debeCeder(participantes, room.localParticipant.identity, capacidad)) {
    await salirParty(room);
    throw new ErrorSalaLlena();
  }

  try {
    await room.localParticipant.setMicrophoneEnabled(true); // pide permiso la primera vez
  } catch (e) {
    await salirParty(room);
    const nombre = e instanceof Error ? e.name : String(e);
    if (/NotAllowed|NotFound|NotReadable|Permission|Overconstrained/i.test(nombre)) throw new ErrorMicro(nombre);
    throw e;
  }

  await room.startAudio().catch(() => h.alNecesitarGesto());
  if (!room.canPlaybackAudio) h.alNecesitarGesto();
  return room;
}

/** Desconecta y quita todos los <audio> adjuntados. Idempotente. */
export async function salirParty(room: Room): Promise<void> {
  salidasPedidas.add(room);
  vaciarAudio();
  await room.disconnect().catch(() => undefined);
}
