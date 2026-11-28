import { Room, RoomEvent } from "livekit-client";
import { SALA_CENTRALITA } from "./tipos";

// Conexión a LiveKit desde el navegador. Dos conexiones: centralita (datos) y party (audio).
// Plan B si fallan dos conexiones a la vez: una sola Room y polling a /api/tablero.

async function pedirToken(sala: string, nombre: string, identity: string): Promise<string> {
  const r = await fetch("/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sala, nombre, identity }),
  });
  if (!r.ok) throw new Error("No se pudo obtener el token");
  const { token } = (await r.json()) as { token: string };
  return token;
}

const urlLiveKit = process.env.NEXT_PUBLIC_LIVEKIT_URL ?? "";

/** Sala de datos: siempre conectada, sin audio. */
export async function conectarCentralita(nombre: string, identity: string): Promise<Room> {
  const room = new Room();
  await room.connect(urlLiveKit, await pedirToken(SALA_CENTRALITA, nombre, identity));
  return room;
}

/** Sala de audio de una party. Se llama al enchufar. */
export async function entrarParty(
  sala: string,
  nombre: string,
  identity: string,
  alCambiarHablantes: (identities: string[]) => void,
): Promise<Room> {
  const room = new Room();
  room.on(RoomEvent.ActiveSpeakersChanged, (s) => alCambiarHablantes(s.map((p) => p.identity)));
  await room.connect(urlLiveKit, await pedirToken(sala, nombre, identity));
  await room.localParticipant.setMicrophoneEnabled(true); // pide permiso la primera vez
  return room;
}

/** Se llama al desenchufar. */
export async function salirParty(room: Room): Promise<void> {
  await room.disconnect();
}
