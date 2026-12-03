import { AccessToken } from "livekit-server-sdk";
import { NextResponse } from "next/server";
import { COLORES_CABLE, LINEAS } from "@/config/lineas";
import { asegurarSala, configLiveKit, crearClienteSalas, ocupantesDe } from "@/lib/salas";
import { decidirAcceso, validarPeticionToken } from "@/lib/token";

export const dynamic = "force-dynamic";

// Firma tokens de LiveKit. El secreto nunca sale del servidor ni se registra.
// 200 { token, url } · 400 datos no válidos · 409 party llena · 500 sin configurar · 503 LiveKit no responde
export async function POST(req: Request) {
  const cfg = configLiveKit();
  if (!cfg) return NextResponse.json({ error: "Servidor sin configurar" }, { status: 500 });

  const v = validarPeticionToken(await req.json().catch(() => null), LINEAS, COLORES_CABLE);
  if (!v.ok) return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  const { sala, nombre, identity, colorCable, numero } = v.peticion;

  const linea = LINEAS.find((l) => l.sala === sala); // undefined → centralita
  if (linea) {
    try {
      const cliente = crearClienteSalas(cfg);
      // LiveKit cierra las salas vacías y las recrea sin límite: se asegura aquí con maxParticipants 4.
      await asegurarSala(cliente, linea);
      // Se cuenta justo antes de firmar. Una identity que ya está dentro (reconexión) no cuenta como nueva.
      const ocupantes = await ocupantesDe(cliente, sala);
      if (decidirAcceso(ocupantes, identity, linea.capacidad) === "llena") {
        return NextResponse.json({ error: "llena" }, { status: 409 });
      }
    } catch (e) {
      // Solo el mensaje del error: nunca la configuración ni el secreto.
      console.error("LiveKit no responde:", e instanceof Error ? e.message : String(e));
      return NextResponse.json({ error: "sin_servicio" }, { status: 503 });
    }
  }

  // Número de abonado como atributo: /api/tablero lo lee y así nadie elige uno que ya está en uso.
  const attributes: Record<string, string> = { colorCable };
  if (numero) {
    attributes.numero = String(numero.numero);
    attributes.numeroDesde = String(numero.desde);
  }
  const at = new AccessToken(cfg.key, cfg.secret, { identity, name: nombre, ttl: "10m", attributes });
  at.addGrant({
    room: sala,
    roomJoin: true,
    canSubscribe: true,
    canPublish: Boolean(linea), // la sala centralita es solo datos
    canPublishData: true,
    // Solo para los atributos "hablando" y "numero" (los lee /api/tablero). Nombre y color vienen firmados en el token.
    canUpdateOwnMetadata: Boolean(linea),
  });
  // La URL del servidor no es secreta; se devuelve aquí para no necesitar NEXT_PUBLIC_.
  return NextResponse.json({ token: await at.toJwt(), url: cfg.url });
}
