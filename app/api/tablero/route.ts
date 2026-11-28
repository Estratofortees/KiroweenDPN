import { RoomServiceClient } from "livekit-server-sdk";
import { NextResponse } from "next/server";
import { LINEAS } from "@/config/lineas";
import type { EstadoTablero } from "@/lib/tipos";

export const dynamic = "force-dynamic";

// Red de seguridad: el cliente consulta cada 5 s para corregir mensajes perdidos.
export async function GET() {
  const url = process.env.LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) {
    return NextResponse.json({ error: "Servidor sin configurar" }, { status: 500 });
  }

  const cliente = new RoomServiceClient(url.replace("wss://", "https://"), key, secret);
  const estado: EstadoTablero = {};
  for (const linea of LINEAS) {
    const participantes = await cliente.listParticipants(linea.sala).catch(() => []);
    estado[linea.id] = {
      abonados: participantes.map((p) => p.identity),
      hablando: [],
    };
  }
  return NextResponse.json({ estado });
}
