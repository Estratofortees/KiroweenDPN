import {
  ConnectionError,
  createLocalAudioTrack,
  DisconnectReason,
  Room,
  RoomEvent,
  Track,
  type LocalAudioTrack,
  type RemoteTrack,
} from "livekit-client";
import { debeCeder } from "./presencia";
import { ErrorMicro, ErrorSalaLlena, ErrorToken } from "./sesionVoz";

// Adaptador del navegador: todo lo que toca livekit-client. Sin lógica de decisión.
// Una sola conexión por abonado, y solo mientras su cable está enchufado: LiveKit Cloud cobra cada
// minuto conectado. La presencia del resto del tablero se lee en el servidor (/api/tablero).
// La URL de LiveKit llega en la respuesta de /api/token: no hay variables NEXT_PUBLIC_.

export { ErrorMicro, ErrorSalaLlena, ErrorToken };

export interface DatosAbonado {
  nombre: string;
  identity: string;
  colorCable: string;
  /** Número de abonado y cuándo se asignó: van al token como atributos. */
  numero?: number;
  numeroDesde?: number;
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

// ---------- Sala de la party (audio) ----------

export interface ManejadoresParty {
  alCambiarHablantes(identities: string[]): void;
  /** Disconnected que no hemos pedido nosotros. */
  alCortarse(): void;
  /** AudioPlaybackStatusChanged con canPlaybackAudio = false: hace falta un gesto. */
  alNecesitarGesto(): void;
  /** Entra o sale alguien de la party. `otros`: participantes remotos que quedan. */
  alCambiarParticipantes(otros: number): void;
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

/** Abre el micrófono sin conectar: si el permiso tarda o se deniega, no corre ningún minuto. */
async function abrirMicro(): Promise<LocalAudioTrack> {
  try {
    return await createLocalAudioTrack(); // pide permiso la primera vez
  } catch (e) {
    const nombre = e instanceof Error ? e.name : String(e);
    if (/NotAllowed|NotFound|NotReadable|Permission|Overconstrained/i.test(nombre)) throw new ErrorMicro(nombre);
    throw e;
  }
}

/** Micro, token, conecta, comprueba que no sobra (debeCeder), publica, startAudio y adjunta el audio remoto. */
export async function entrarParty(
  sala: string,
  datos: DatosAbonado,
  capacidad: number,
  h: ManejadoresParty,
): Promise<Room> {
  const micro = await abrirMicro();
  let token: string;
  let url: string;
  try {
    ({ token, url } = await pedirToken(sala, datos));
  } catch (e) {
    micro.stop();
    throw e;
  }
  const room = new Room({ adaptiveStream: true, dynacast: true });
  const avisarParticipantes = () => h.alCambiarParticipantes(room.remoteParticipants.size);

  room
    .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
      if (track.kind === Track.Kind.Audio) contenedorAudio().appendChild(track.attach());
    })
    .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      track.detach().forEach((el) => el.remove());
    })
    .on(RoomEvent.ActiveSpeakersChanged, (hablantes) => h.alCambiarHablantes(hablantes.map((p) => p.identity)))
    .on(RoomEvent.ParticipantConnected, avisarParticipantes)
    .on(RoomEvent.ParticipantDisconnected, avisarParticipantes)
    .on(RoomEvent.AudioPlaybackStatusChanged, () => {
      if (!room.canPlaybackAudio) h.alNecesitarGesto();
    })
    .on(RoomEvent.Disconnected, (motivo?: DisconnectReason) => {
      vaciarAudio();
      micro.stop();
      if (!salidasPedidas.has(room)) {
        console.info("Party cortada", motivo);
        h.alCortarse();
      }
    });

  try {
    await room.connect(url, token);
  } catch (e) {
    micro.stop();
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
    await room.localParticipant.publishTrack(micro);
  } catch (e) {
    await salirParty(room);
    throw e;
  }

  await room.startAudio().catch(() => h.alNecesitarGesto());
  if (!room.canPlaybackAudio) h.alNecesitarGesto();
  avisarParticipantes();
  return room;
}

/**
 * Publica si estoy hablando como atributo del participante: /api/tablero lo lee con listParticipants
 * y así las demás líneas ven la lámpara sin conectarse a esta sala.
 */
export async function publicarHablando(room: Room, hablando: boolean): Promise<void> {
  await room.localParticipant.setAttributes({ hablando: hablando ? "1" : "0" });
}

/** Publica un número de abonado nuevo (tras una colisión) en los atributos del participante. */
export async function publicarNumero(room: Room, numero: number, desde: number): Promise<void> {
  await room.localParticipant.setAttributes({ numero: String(numero), numeroDesde: String(desde) });
}
/** Desconecta y quita todos los <audio> adjuntados. Idempotente. */
export async function salirParty(room: Room): Promise<void> {
  salidasPedidas.add(room);
  vaciarAudio();
  await room.disconnect().catch(() => undefined); // también para y libera el micrófono
}
