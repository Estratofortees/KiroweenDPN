import { RoomServiceClient } from "livekit-server-sdk";
import type { Linea } from "./tipos";

// Gestor de salas del servidor. Solo se usa desde las rutas API (nunca en el navegador).

/** Parte de RoomServiceClient que usamos. Se inyecta para poder probar con un doble. */
export interface ClienteSalas {
  listRooms(nombres?: string[]): Promise<{ name: string; maxParticipants: number }[]>;
  createRoom(opts: { name: string; maxParticipants: number; emptyTimeout: number }): Promise<unknown>;
  listParticipants(
    sala: string,
  ): Promise<{ identity: string; name: string; attributes: Record<string, string>; joinedAt: bigint }[]>;
}

/** LiveKit cierra una sala vacía tras este tiempo; se vuelve a crear con el siguiente token. */
export const EMPTY_TIMEOUT_S = 600;

/** wss:// → https://, ws:// → http://. El resto se deja igual. */
export function urlHttp(urlLiveKit: string): string {
  if (urlLiveKit.startsWith("wss://")) return "https://" + urlLiveKit.slice("wss://".length);
  if (urlLiveKit.startsWith("ws://")) return "http://" + urlLiveKit.slice("ws://".length);
  return urlLiveKit;
}

export interface ConfigLiveKit {
  url: string;
  key: string;
  secret: string;
}

/** Lee las variables de entorno; null si falta alguna. Nunca registra sus valores. */
export function configLiveKit(): ConfigLiveKit | null {
  const url = process.env.LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) {
    const faltan = [!url && "LIVEKIT_URL", !key && "LIVEKIT_API_KEY", !secret && "LIVEKIT_API_SECRET"].filter(Boolean);
    console.warn(`LiveKit sin configurar: faltan ${faltan.join(", ")}`);
    return null;
  }
  return { url, key, secret };
}

export function crearClienteSalas(cfg: ConfigLiveKit): ClienteSalas {
  return new RoomServiceClient(urlHttp(cfg.url), cfg.key, cfg.secret);
}

/** LiveKit responde 404 "not_found" al listar una sala que no existe (o que se está cerrando). */
function esSalaInexistente(e: unknown): boolean {
  const err = e as { status?: number; code?: string; message?: string } | null;
  return err?.status === 404 || err?.code === "not_found" || /does not exist/i.test(err?.message ?? "");
}

/** Identities dentro de la sala. Una sala que no existe cuenta como vacía; otros fallos se lanzan. */
export async function ocupantesDe(cliente: ClienteSalas, sala: string): Promise<string[]> {
  try {
    return (await cliente.listParticipants(sala)).map((p) => p.identity);
  } catch (e) {
    if (esSalaInexistente(e)) return [];
    throw e;
  }
}

/**
 * Crea la sala si no existe, con maxParticipants = linea.capacidad.
 * Lanza si LiveKit no responde (la ruta lo convierte en 503).
 */
export async function asegurarSala(cliente: ClienteSalas, linea: Linea): Promise<void> {
  const existentes = await cliente.listRooms([linea.sala]);
  if (existentes.some((s) => s.name === linea.sala)) return;
  await cliente.createRoom({ name: linea.sala, maxParticipants: linea.capacidad, emptyTimeout: EMPTY_TIMEOUT_S });
}
