import { AccessToken } from "livekit-server-sdk";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.LIVEKIT_URL;
  if (!apiKey || !apiSecret || !url) {
    return NextResponse.json({ error: "Servidor sin configurar" }, { status: 500 });
  }

  const cuerpo = (await req.json().catch(() => null)) as
    | { sala?: unknown; nombre?: unknown; identity?: unknown }
    | null;
  const sala = typeof cuerpo?.sala === "string" ? cuerpo.sala : "";
  const nombre = typeof cuerpo?.nombre === "string" ? cuerpo.nombre.trim().slice(0, 30) : "";
  const identity = typeof cuerpo?.identity === "string" ? cuerpo.identity : "";
  if (!/^[a-z0-9-]{1,40}$/.test(sala) || !nombre || !/^[\w-]{1,64}$/.test(identity)) {
    return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  }

  const at = new AccessToken(apiKey, apiSecret, { identity, name: nombre, ttl: "10m" });
  at.addGrant({
    room: sala,
    roomJoin: true,
    canSubscribe: true,
    canPublish: sala !== "centralita", // la sala centralita es solo datos
    canPublishData: true,
  });
  // La URL del servidor no es secreta; se devuelve aquí para no necesitar NEXT_PUBLIC_.
  return NextResponse.json({ token: await at.toJwt(), url });
}
